# Automatic, bounded cloud sync

Status: accepted

Amends 0001's explicit Push policy. Enrolled, unpaused workspaces save automatically after local edits. Independent entity changes use the existing three-way merge; competing edits to the same entity retain the explicit Push local / Pull cloud choice. Requests continue to carry the expected cloud version.

Local snapshot observation batches edits for two seconds. Automatic attempts have a fifteen-second cooldown shared across tabs through an atomic enrollment transaction. Web Locks also prevent overlapping automatic requests across tabs where supported. There is no polling: cloud checks occur on returning to the visible app or coming online, at most once a minute per tab. Hidden, offline, paused, and conflicting workspaces do not start automatic requests.

Failed automatic attempts retry after thirty seconds and sixty seconds, then stop until a return/online event or explicit reconnect. A session recovery can make multiple authentication requests within one attempt. Manual Sync now bypasses the automatic cooldown. Edits made during a request remain queued; automatic local replacement compares the observed hash inside the replacement transaction before applying cloud data.

The cloud control shows saving, pending, saved, paused, disconnected, and conflict states. Its popover dismisses on outside interaction, Escape, navigation, or shortly after a successful save made while open. Conflicts and failures remain available for a user choice.

Consequences: changes propagate with a short delay, and remote-only edits appear when another device returns to the app. A continuously visible idle app does not discover remote changes until Sync now or a return event. Local backup imports join the same automatic save flow when sync is active.

## Amendment, 2026-12-28

- Pulls and merges keep the Dexie id of every row they already know, so open pages and forms survive them.
- Pairing records the local rows the user agreed to replace as the merge base. If the first download fails, the next sync still pulls instead of asking, and keeps only what was logged since.
- An upload's hash is stored before it is sent. If the answer is lost, the next sync recognises its own upload.
- A 413 or a cloud copy that needs repair is not retried automatically. A return event restarts retries once they have stopped.
- Forgetting an enrollment also logs the browser's session out.
- Edits batch for half a second instead of two, so a brew saved just before the phone is locked usually gets out. The fifteen-second cooldown still bounds uploads.
- Opening or returning checks the cloud at once and asks for the snapshot first. The session is only restored when the server refuses.
