/**
 * Keeps one runner's slot in a restream room in step with their game.
 *
 * The conversation with the layout site is deliberately dull: every message
 * is a PATCH carrying only what differs between the game and the room (often
 * nothing), and every answer is the room's current state. So the same
 * request serves as hello, as update, and as heartbeat -- and because we
 * always diff against what the room *actually* holds, a board that was reset
 * or hand-edited on the other end is put right at the next beat.
 */
import isEqual from "lodash/isEqual";
import { RestreamLink, restreamRoomUrl } from "./link";
import {
  progressOps,
  RestreamOp,
  RestreamRoomState,
  RunnerProgress,
} from "./progress";

export type RestreamStatus =
  /** Have not heard back from the room yet. */
  | "connecting"
  /** Linked, but there is no game in progress to report. */
  | "waiting"
  /** The room shows what the game shows. */
  | "live"
  /** Cannot reach the layout site (or it refused); retrying. */
  | "offline"
  /** The key is no longer accepted. Terminal. */
  | "revoked"
  /** The room no longer exists. Terminal. */
  | "closed";

export type RestreamSnapshot = {
  status: RestreamStatus;
  /** What the room calls this runner, once known. */
  playerName: string | null;
  /** The room is set up for a game other than FF6WC. */
  wrongGame: boolean;
  /** Last problem reported, for the curious. */
  error: string | null;
};

export const INITIAL_SNAPSHOT: RestreamSnapshot = {
  status: "connecting",
  playerName: null,
  wrongGame: false,
  error: null,
};

/** Let a burst of changes (one boss = boss + check + esper) travel together. */
const DEBOUNCE_MS = 250;
/** Check in this often even with nothing new, so the room knows we're alive. */
const HEARTBEAT_MS = 45 * 1000;
const FIRST_RETRY_MS = 3 * 1000;
/** The room may normalise what we send; don't chase it forever in one go. */
const MAX_ROUNDS = 3;

export class RestreamClient {
  private room: RestreamRoomState | null = null;
  private progress: RunnerProgress | null = null;
  private snapshot: RestreamSnapshot = INITIAL_SNAPSHOT;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private running = false;
  private busy = false;
  private rerun = false;
  private failures = 0;

  constructor(
    private readonly link: RestreamLink,
    private readonly onChange: (snapshot: RestreamSnapshot) => void,
  ) {}

  public start(): void {
    this.running = true;
    void this.sync();
  }

  public stop(): void {
    this.running = false;
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  /**
   * Tell the client what the game currently shows; `null` for "no game in
   * progress", in which case the room is left exactly as it is.
   */
  public setProgress(progress: RunnerProgress | null): void {
    if (isEqual(progress, this.progress)) return;
    this.progress = progress;
    this.schedule(DEBOUNCE_MS);
  }

  private schedule(delayMs: number): void {
    if (!this.running) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.sync(), delayMs);
  }

  private publish(update: Partial<RestreamSnapshot>): void {
    const next = { ...this.snapshot, ...update };
    if (isEqual(next, this.snapshot)) return;
    this.snapshot = next;
    this.onChange(next);
  }

  /** What the room is still missing. Nothing, until we have seen the room. */
  private pendingOps(): Array<RestreamOp> {
    if (!this.room || !this.progress) return [];
    return progressOps(this.progress, this.link.player, this.room);
  }

  private async sync(): Promise<void> {
    if (!this.running) return;
    if (this.busy) {
      this.rerun = true;
      return;
    }
    this.busy = true;

    let nextDelay = HEARTBEAT_MS;
    try {
      let ops = this.pendingOps();
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const response = await this.send(ops);
        if (!this.running) return;

        if (response.status === 401 || response.status === 404) {
          this.stop();
          this.publish({
            status: response.status === 401 ? "revoked" : "closed",
          });
          return;
        }
        if (!response.ok) {
          throw new Error(await describeFailure(response));
        }

        const { state } = (await response.json()) as {
          state: RestreamRoomState;
        };
        this.room = state;
        ops = this.pendingOps();
        if (!ops.length) break;
      }

      this.failures = 0;
      this.publish({
        status: this.progress ? "live" : "waiting",
        playerName: this.room?.playerNames?.[this.link.player] || null,
        wrongGame: !!this.room?.gameId && this.room.gameId !== "ff6wc",
        error: null,
      });
    } catch (err) {
      this.failures += 1;
      nextDelay = Math.min(
        FIRST_RETRY_MS * 2 ** (this.failures - 1),
        HEARTBEAT_MS,
      );
      this.publish({
        status: "offline",
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      this.busy = false;
    }

    if (this.rerun) {
      this.rerun = false;
      nextDelay = 0;
    }
    this.schedule(nextDelay);
  }

  private send(ops: Array<RestreamOp>): Promise<Response> {
    return fetch(restreamRoomUrl(this.link), {
      method: "PATCH",
      mode: "cors",
      cache: "no-store",
      headers: {
        // URI-encoded, as the room API expects: headers can't carry Unicode.
        Authorization: `Bearer ${encodeURIComponent(this.link.key)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ops }),
    });
  }
}

async function describeFailure(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body?.error) return body.error;
  } catch {
    // not JSON; fall through
  }
  return `The restream site answered HTTP ${response.status}.`;
}
