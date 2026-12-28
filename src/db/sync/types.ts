import type { AnyWorkspaceSnapshot } from "@/lib/api/snapshotSchema";

export type Enrollment = {
	id: "current";
	workspaceId: number;
	syncCode: string;
	paused: boolean;
	cloudVersion: number;
	/** Latest conflicting version; cloudVersion remains the last agreed version. */
	conflictVersion?: number;
	lastSyncedHash: string;
	/** Hash of an upload whose answer has not arrived; proves it landed. */
	sentHash?: string;
	lastSyncedAt?: number;
	/** Shared across tabs to bound automatic requests. */
	lastAutoSyncAt?: number;
	/**
	 * Last snapshot both sides agreed on; the base for three-way merges. May
	 * predate the current schema: always read through upgradeSnapshot().
	 */
	baseSnapshot?: AnyWorkspaceSnapshot;
	updatedAt: number;
};
