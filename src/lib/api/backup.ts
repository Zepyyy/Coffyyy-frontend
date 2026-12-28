import type { AnyWorkspaceSnapshot } from "./snapshotSchema";
import { readLocalSnapshot, replaceLocalSnapshot } from "./workspace";

export async function exportLocalSnapshot() {
	return JSON.stringify(await readLocalSnapshot(), null, 2);
}

/** Accepts any snapshot schema this client can upgrade. */
export async function importLocalSnapshot(json: string) {
	await replaceLocalSnapshot(JSON.parse(json) as AnyWorkspaceSnapshot);
}
