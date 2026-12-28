import {
	snapshotHash,
	type WorkspaceResponse,
	type WorkspaceSnapshot,
} from "@/lib/api/snapshotSchema";
import { mergeSnapshots } from "./merge";
import type { Enrollment } from "./types";

export type SyncPlan =
	/** Local becomes the cloud copy. Writes nothing when they already match. */
	| { action: "pull" }
	| { action: "push" }
	/** Apply the merge here, then upload it. */
	| { action: "merge"; snapshot: WorkspaceSnapshot }
	/** The same entity changed on both sides: the user chooses. */
	| { action: "conflict" };

export function isEmptySnapshot(snapshot: WorkspaceSnapshot) {
	return (
		snapshot.beans.length +
			snapshot.machines.length +
			snapshot.brews.length +
			snapshot.recipes.length ===
		0
	);
}

/** Decides how this browser and the cloud become equal again. */
export function planSync(
	local: WorkspaceSnapshot,
	remote: WorkspaceResponse,
	enrollment: Enrollment,
): SyncPlan {
	const localHash = snapshotHash(local);
	const remoteHash = snapshotHash(remote.snapshot);
	if (localHash === remoteHash || localHash === enrollment.lastSyncedHash)
		return { action: "pull" };
	if (remote.version === enrollment.cloudVersion) return { action: "push" };
	// The cloud holds our last upload, only its answer got lost.
	const base =
		remoteHash === enrollment.sentHash
			? remote.snapshot
			: enrollment.baseSnapshot;
	// Never let an empty browser compete with a journal it has not seen.
	if (!base) return { action: isEmptySnapshot(local) ? "pull" : "conflict" };
	const merged = mergeSnapshots(base, local, remote.snapshot);
	if (merged.conflicts.length > 0) return { action: "conflict" };
	if (snapshotHash(merged.snapshot) === remoteHash) return { action: "pull" };
	return { action: "merge", snapshot: merged.snapshot };
}
