## Static build steps

0. Install pnpm (see balance-and-ruin README)
1. Git clone the repo
2. cd apps/tempest
3. pnpm build
4. cd out/
5. python -m http.server
6. Open browser to http://localhost:8000

## Restream link

A restreamer can hand a runner a link that plugs this tracker into a room on a
restream layout site, so the runner's progress appears on the broadcast
without anyone tracking it by hand. The link is this tracker's own address
with the details in the fragment:

```
https://<tracker>/#restream=<layout site>&room=<room>&player=<1-4>&key=<runner key>
```

- Opening the link (or pasting it under "Racing on a restream?") stores it in
  `localStorage` and removes it from the address bar. **Copy OBS link** gives
  the same link for the `/obs/` view, since an OBS browser source has its own
  storage.
- Only auto mode reports, and only while a game is in progress: characters,
  esper / dragon / boss / check counts, and the "Unlock Final Kefka" and
  "Unlock KT Skip" objective results. Nothing is sent from the title screen
  or the pre-game menu.
- The tracker sends just what differs between the game and the room
  (`PATCH <layout site>/api/rooms/<room>`, runner key as a bearer token), and
  checks in every 45 s so the room can tell it is alive.
- If the key is revoked or the room is closed, the link is dropped.

The code lives in `restream/` (link parsing, game → room mapping, the sync
client) and `components/RestreamLink/` (the status panel).
