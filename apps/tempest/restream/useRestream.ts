import React from "react";
import { GetSaveDataResponse } from "~/types/tracker";
import {
  loadStoredRestreamLink,
  parseRestreamLink,
  RestreamLink,
  storeRestreamLink,
  takeRestreamLinkFromUrl,
} from "./link";
import { toRunnerProgress } from "./progress";
import {
  INITIAL_SNAPSHOT,
  RestreamClient,
  RestreamSnapshot,
} from "./RestreamClient";

export type Restream = RestreamSnapshot & {
  /** The room this tracker reports to, if any. */
  link: RestreamLink | null;
  /** Why the last link stopped working, if it did. */
  notice: string | null;
  /** Adopt a pasted link. False if it is not a restream link. */
  connect: (text: string) => boolean;
  disconnect: () => void;
};

const ENDED = {
  revoked:
    "Your restream link was revoked. Ask the restreamer for a fresh one.",
  closed: "That restream room has been closed.",
};

/**
 * Reports `data` -- the latest reading from the game, or null when there is
 * none -- to the restream room this browser is linked to, if any.
 */
export function useRestream(data: GetSaveDataResponse | null): Restream {
  const [link, setLink] = React.useState<RestreamLink | null>(null);
  const [snapshot, setSnapshot] = React.useState(INITIAL_SNAPSHOT);
  const [notice, setNotice] = React.useState<string | null>(null);
  const client = React.useRef<RestreamClient | null>(null);

  // A link in the address bar beats a remembered one; either way it ends up
  // in localStorage and out of sight.
  React.useEffect(() => {
    const fromUrl = takeRestreamLinkFromUrl();
    if (fromUrl) storeRestreamLink(fromUrl);
    setLink(fromUrl ?? loadStoredRestreamLink());
  }, []);

  React.useEffect(() => {
    if (!link) return;
    setSnapshot(INITIAL_SNAPSHOT);
    const current = new RestreamClient(link, (next) => {
      setSnapshot(next);
      if (next.status === "revoked" || next.status === "closed") {
        // A dead link stays dead; don't keep knocking every time we load.
        storeRestreamLink(null);
        setNotice(ENDED[next.status]);
        setLink(null);
      }
    });
    client.current = current;
    current.start();
    return () => {
      current.stop();
      client.current = null;
    };
  }, [link]);

  const progress = React.useMemo(() => toRunnerProgress(data), [data]);
  React.useEffect(() => {
    client.current?.setProgress(progress);
  }, [progress, link]);

  const connect = React.useCallback((text: string) => {
    const pasted = parseRestreamLink(text);
    if (!pasted) return false;
    storeRestreamLink(pasted);
    setNotice(null);
    setLink(pasted);
    return true;
  }, []);

  const disconnect = React.useCallback(() => {
    storeRestreamLink(null);
    setNotice(null);
    setLink(null);
  }, []);

  return { ...snapshot, link, notice, connect, disconnect };
}
