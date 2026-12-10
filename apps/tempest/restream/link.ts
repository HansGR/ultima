/**
 * A "restream link" plugs this tracker into a room on a restream layout
 * site, so the runner's progress shows up on the broadcast without anyone
 * tracking it by hand.
 *
 * The restreamer sends each runner a link to this tracker with the details
 * in the URL fragment:
 *
 *   https://<tracker>/#restream=<layout site>&room=<room>&player=<1-4>&key=<runner key>
 *
 * The runner key only lets its holder update that one player's progress.
 * It is still not something to show on stream, so it is moved out of the
 * address bar and into localStorage as soon as it arrives.
 */

export type RestreamLink = {
  /** Origin of the restream layout site, e.g. "https://layout.example". */
  origin: string;
  room: string;
  /** 0-based player slot. */
  player: number;
  key: string;
};

const STORAGE_KEY = "ff6wc-restream-link";
const ROOM_PATTERN = /^[a-z0-9][a-z0-9-]{2,39}$/;
const MAX_PLAYERS = 4;

const isLocalhost = (hostname: string) =>
  hostname === "localhost" || hostname === "127.0.0.1";

/**
 * Accepts a whole link, or just its fragment. Returns null for anything
 * that is not a complete, plausible restream link.
 */
export function parseRestreamLink(text: string): RestreamLink | null {
  const trimmed = text.trim();
  const fragment = trimmed.includes("#")
    ? trimmed.slice(trimmed.indexOf("#") + 1)
    : trimmed;
  const params = new URLSearchParams(fragment);

  const room = params.get("room") ?? "";
  const key = params.get("key") ?? "";
  const playerNumber = Number(params.get("player"));

  let site: URL;
  try {
    site = new URL(params.get("restream") ?? "");
  } catch {
    return null;
  }
  // Progress (and the key) should not travel in the clear; plain http is
  // only for someone developing against their own machine.
  const secure =
    site.protocol === "https:" ||
    (site.protocol === "http:" && isLocalhost(site.hostname));

  if (!secure || !ROOM_PATTERN.test(room)) return null;
  if (!key || key.length > 200) return null;
  if (
    !Number.isInteger(playerNumber) ||
    playerNumber < 1 ||
    playerNumber > MAX_PLAYERS
  ) {
    return null;
  }

  return { origin: site.origin, room, player: playerNumber - 1, key };
}

export function restreamLinkFragment(link: RestreamLink): string {
  const params = new URLSearchParams({
    restream: link.origin,
    room: link.room,
    player: String(link.player + 1),
    key: link.key,
  });
  return params.toString();
}

/** The room's API endpoint on the layout site. */
export function restreamRoomUrl(link: RestreamLink): string {
  return `${link.origin}/api/rooms/${encodeURIComponent(link.room)}`;
}

/**
 * If the address bar carries a restream link, return it and scrub the
 * address bar (the key has no business being on screen).
 */
export function takeRestreamLinkFromUrl(): RestreamLink | null {
  if (typeof window === "undefined" || !window.location.hash) return null;
  const link = parseRestreamLink(window.location.hash);
  if (!link) return null;
  try {
    window.history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
  } catch {
    // ignore
  }
  return link;
}

export function loadStoredRestreamLink(): RestreamLink | null {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored ? parseRestreamLink(stored) : null;
  } catch {
    return null;
  }
}

export function storeRestreamLink(link: RestreamLink | null): void {
  try {
    if (link) {
      window.localStorage.setItem(STORAGE_KEY, restreamLinkFragment(link));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Storage blocked: the link simply won't survive a reload.
  }
}
