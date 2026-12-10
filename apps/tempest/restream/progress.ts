/**
 * Translating what the tracker reads from the game into what a restream
 * room stores for one runner.
 */
import { FF6Character } from "@ff6wc/ff6-types";
import { GetSaveDataResponse } from "~/types/tracker";

/** What a restream room shows for one runner. */
export type RunnerProgress = {
  /** In `RESTREAM_CHARACTER_ORDER`. */
  characters: Array<boolean>;
  espers: number;
  dragons: number;
  bosses: number;
  checks: number;
  finalKefkaUnlocked: boolean;
  ktSkipUnlocked: boolean;
};

/** The layout site's character order (which is not the game's). */
export const RESTREAM_CHARACTER_ORDER: ReadonlyArray<FF6Character> = [
  "terra",
  "celes",
  "edgar",
  "sabin",
  "cyan",
  "gau",
  "shadow",
  "mog",
  "locke",
  "relm",
  "strago",
  "setzer",
  "gogo",
  "umaro",
];

/** Upper bounds the room accepts; anything beyond is not a real game state. */
const LIMITS = { espers: 27, dragons: 8, bosses: 99, checks: 999 };

const isCount = (value: unknown, max: number): value is number =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value >= 0 &&
  value <= max;

/**
 * Returns null unless `data` looks like a game in progress.
 *
 * Every Worlds Collide game starts with at least one character, so "nobody
 * recruited" means we are looking at a title screen, the pre-game menu, or
 * RAM that has not been initialised. Broadcasting that would wipe the
 * runner's board every time they reset the console.
 */
export function toRunnerProgress(
  data: GetSaveDataResponse | null | undefined,
): RunnerProgress | null {
  if (!data?.characters) return null;

  const characters = RESTREAM_CHARACTER_ORDER.map(
    (name) => data.characters[name] === true,
  );
  if (!characters.some(Boolean)) return null;

  const { esperCount, dragonCount, bossCount, checkCount } = data;
  if (
    !isCount(esperCount, LIMITS.espers) ||
    !isCount(dragonCount, LIMITS.dragons) ||
    !isCount(bossCount, LIMITS.bosses) ||
    !isCount(checkCount, LIMITS.checks)
  ) {
    return null;
  }

  return {
    characters,
    espers: esperCount,
    dragons: dragonCount,
    bosses: bossCount,
    checks: checkCount,
    finalKefkaUnlocked: data.finalKefkaUnlocked === true,
    ktSkipUnlocked: data.ktSkipUnlocked === true,
  };
}

/** The slice of a room's state this tracker reads and writes. */
export type RestreamRoomState = {
  gameId?: string;
  playerCount?: number;
  playerNames?: Array<string>;
  playerCharacters?: Array<Array<boolean>>;
  playerEsperCounts?: Array<number>;
  playerDragonCounts?: Array<number>;
  playerBossCounts?: Array<number>;
  playerCheckCounts?: Array<number>;
  playerKefkaUnlock?: Array<boolean>;
  playerKefkaSkip?: Array<boolean>;
};

/** One "set this leaf to that value" instruction, as the room API takes them. */
export type RestreamOp = { path: Array<string | number>; value: unknown };

/**
 * The smallest set of changes that makes the room agree with the game for
 * `player`. Empty when the room is already right, so an idle tracker costs
 * the layout site nothing but a heartbeat.
 */
export function progressOps(
  progress: RunnerProgress,
  player: number,
  room: RestreamRoomState,
): Array<RestreamOp> {
  const ops: Array<RestreamOp> = [];
  const set = (field: keyof RestreamRoomState, value: number | boolean) => {
    const column = room[field] as Array<unknown> | undefined;
    if (column?.[player] !== value) ops.push({ path: [field, player], value });
  };

  const row = room.playerCharacters?.[player];
  if (Array.isArray(row) && row.length === progress.characters.length) {
    progress.characters.forEach((recruited, slot) => {
      if (row[slot] !== recruited) {
        ops.push({
          path: ["playerCharacters", player, slot],
          value: recruited,
        });
      }
    });
  } else {
    ops.push({
      path: ["playerCharacters", player],
      value: progress.characters,
    });
  }

  set("playerEsperCounts", progress.espers);
  set("playerDragonCounts", progress.dragons);
  set("playerBossCounts", progress.bosses);
  set("playerCheckCounts", progress.checks);
  set("playerKefkaUnlock", progress.finalKefkaUnlocked);

  // One-way: the game un-sets this bit when the skip is *used*, and the
  // broadcast should not take the runner's achievement back at that moment.
  if (progress.ktSkipUnlocked) set("playerKefkaSkip", true);

  return ops;
}
