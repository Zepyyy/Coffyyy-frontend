# Coffyyy context

Shared language for Coffyyy's brewing domain, local-first workspace and optional snapshot sync.

## Brewing

**Brew method**:
A fixed, built-in way of making coffee: Espresso, Pour-over (V60), or Moka. Not user-defined.
_Avoid_: machine type, brew type

**Brewer**:
The equipment a brew is made with (espresso machine, V60, moka pot). Each Brewer has exactly one Brew method, locked once it has brews. A Brew records its own method, copied from its Brewer when logged.
_Avoid_: machine, equipment

**Recipe**:
A reusable target for a Brew method (optionally tied to a bean) that brews can follow. Each brew records its actuals and may link to the Recipe it followed. A Recipe can be promoted from a good brew. Moka has no Recipes.
_Avoid_: settings, preset

**Crest**:
What tells a bean apart at a glance: a drawing and a cloth, on its bag and wherever it is listed. Its flavors choose it unless you do.
_Avoid_: icon, avatar, theme


## Workspace

**Local workspace**:
The app data currently held by one browser. It remains usable without sync.
_Avoid_: local account, local user

**Cloud workspace**:
The one shared remote workspace paired by a sync code.
_Avoid_: cloud account, remote database

**Enrollment**:
This browser's durable association with one cloud workspace. Enrollment survives temporary session failure and is separate from the current sync session.
_Avoid_: login, account

**Sync code**:
A reusable bearer credential that authorizes pairing or reconnecting to a cloud workspace.
_Avoid_: password, CSRF token

## Sync lifecycle

**Sync session**:
The temporary authenticated browser connection used to access an enrolled cloud workspace.
_Avoid_: enrollment, workspace identity

**Sync state**:
The user's current relationship with sync: Local, Sync active, Sync paused, Sync disconnected, or Sync conflict.
_Avoid_: auth state

**Pause sync**:
A durable choice to stop push and pull while leaving the local workspace fully usable and the enrollment intact.
_Avoid_: disconnect, forget workspace

**Reconnect**:
An explicit or bounded automatic attempt to restore a sync session for existing enrollment. It never creates a new workspace.
_Avoid_: enable sync

**Forget enrollment**:
Removing this browser's local association with a cloud workspace without deleting the cloud workspace or local app data.
_Avoid_: delete workspace, delete account

## Snapshot operations

**Workspace snapshot**:
One complete, versioned representation of beans, Brewers (`machines`), brews, Recipes, stable local IDs, and their relationships. Older versions are upgraded, never discarded.
_Avoid_: change feed, sync batch

**Push**:
A version-checked replacement of the cloud workspace with the current local snapshot. Automatic after edits; explicit when resolving a sync conflict.
_Avoid_: upload changes

**Pull**:
An automatic or explicit replacement of the local workspace with the current cloud snapshot.
_Avoid_: merge, recovery

**Sync conflict**:
A local snapshot and cloud snapshot changed the same entity differently since the last common state, requiring a choice between Push local, Pull cloud, or dismissal. Independent entity changes merge automatically.
_Avoid_: merge conflict, recovery case
