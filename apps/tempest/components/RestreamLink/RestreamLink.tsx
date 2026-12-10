import { Button, Input } from "@ff6wc/ui";
import { cx } from "cva";
import React from "react";
import { restreamLinkFragment } from "~/restream/link";
import { RestreamStatus } from "~/restream/RestreamClient";
import { useRestream } from "~/restream/useRestream";
import { GetSaveDataResponse } from "~/types/tracker";

type Props = {
  /** Latest reading from the game; null while there is none. */
  data: GetSaveDataResponse | null;
  /** For OBS views: no controls, just a status pip. */
  compact?: boolean;
};

const STATUS: Record<RestreamStatus, { dot: string; text: string }> = {
  connecting: { dot: "bg-slate-400 animate-pulse", text: "Connecting…" },
  waiting: {
    dot: "bg-sky-400 animate-pulse",
    text: "Linked. Waiting for a game in progress…",
  },
  live: {
    dot: "bg-emerald-400 shadow-[0_0_8px_2px_rgba(52,211,153,0.6)]",
    text: "Live: your progress is on the broadcast",
  },
  offline: {
    dot: "bg-amber-400 animate-pulse",
    text: "Can't reach the restream; retrying…",
  },
  revoked: { dot: "bg-rose-400", text: "Link revoked" },
  closed: { dot: "bg-rose-400", text: "Room closed" },
};

const panel =
  "w-full max-w-xl mx-auto mt-3 mb-6 rounded-lg border-1 border-slate-700 bg-slate-900/80 px-4 py-3 text-sm text-slate-200 font-roboto";

/**
 * Hooks the autotracker up to a restream room, so a runner's progress
 * reaches the broadcast layout without anyone tracking it by hand.
 */
export function RestreamLink({ data, compact = false }: Props) {
  const restream = useRestream(data);
  const { link, status } = restream;

  const [expanded, setExpanded] = React.useState(false);
  const [pasted, setPasted] = React.useState("");
  const [rejected, setRejected] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  if (compact) {
    return link ? (
      <span
        className={cx(
          "fixed bottom-1 right-1 block w-2 h-2 rounded-full",
          STATUS[status].dot,
        )}
        title={`Restream: ${STATUS[status].text}`}
        data-testid="restream-status"
        data-status={status}
      />
    ) : null;
  }

  if (!link) {
    const submit = (event: React.FormEvent) => {
      event.preventDefault();
      const accepted = restream.connect(pasted);
      setRejected(!accepted);
      if (accepted) {
        setPasted("");
        setExpanded(false);
      }
    };

    if (!expanded && !restream.notice) {
      return (
        <button
          type="button"
          className="mt-3 mb-6 font-roboto text-xs text-slate-400 underline decoration-dotted underline-offset-4 hover:text-emerald-300"
          onClick={() => setExpanded(true)}
          data-testid="restream-expand"
        >
          Racing on a restream? Link this tracker to it
        </button>
      );
    }

    return (
      <section className={panel} data-testid="restream-panel">
        {restream.notice ? (
          <p className="mb-2 text-amber-300" data-testid="restream-notice">
            {restream.notice}
          </p>
        ) : null}
        <p className="mb-2 text-xs text-slate-400">
          Paste the link your restreamer sent you. While this tracker is
          connected to your game, your characters, espers, dragons, bosses and
          checks will show up on the broadcast by themselves.
        </p>
        <form className="flex gap-2" onSubmit={submit}>
          <Input
            className="flex-1 min-w-0"
            type="password"
            autoComplete="off"
            placeholder="Restream link"
            aria-label="Restream link"
            value={pasted}
            onChange={(event) => {
              setPasted(event.target.value);
              setRejected(false);
            }}
            data-testid="restream-input"
          />
          <Button type="submit" size="small" variant="primary">
            Link tracker
          </Button>
        </form>
        {rejected ? (
          <p
            className="mt-2 text-xs text-rose-300"
            data-testid="restream-rejected"
          >
            That doesn&apos;t look like a restream link. Copy the whole thing,
            including everything after the #.
          </p>
        ) : null}
      </section>
    );
  }

  const copyObsLink = async () => {
    const url = `${window.location.origin}/obs/#${restreamLinkFragment(link)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("OBS browser source URL:", url);
    }
  };

  const who = restream.playerName
    ? `${restream.playerName} (player ${link.player + 1})`
    : `player ${link.player + 1}`;

  return (
    <section className={panel} data-testid="restream-panel">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className={cx(
            "w-2.5 h-2.5 rounded-full shrink-0",
            STATUS[status].dot,
          )}
          data-testid="restream-status"
          data-status={status}
        />
        <div className="flex-1 min-w-0">
          <div>
            Restream room{" "}
            <span className="font-mono text-emerald-300">{link.room}</span>
            <span className="text-slate-400"> · you are {who}</span>
          </div>
          <div
            className="text-xs text-slate-400"
            title={restream.error ?? undefined}
          >
            {STATUS[status].text}
          </div>
        </div>
        <Button
          size="small"
          variant="outline"
          className="!text-slate-200 !border-slate-600 hover:!bg-slate-800"
          onClick={copyObsLink}
        >
          {copied ? "Copied!" : "Copy OBS link"}
        </Button>
        <Button size="small" onClick={restream.disconnect}>
          Unlink
        </Button>
      </div>
      {restream.wrongGame ? (
        <p className="mt-2 text-xs text-amber-300">
          Heads up: that room isn&apos;t showing the FF6WC layout right now, so
          your progress won&apos;t be visible until the restreamer switches it.
        </p>
      ) : null}
    </section>
  );
}

export default RestreamLink;
