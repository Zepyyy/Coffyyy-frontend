import {
	type AnyWorkspaceSnapshot,
	snapshotHash,
	type WorkspaceSnapshot,
} from "./snapshotSchema";
import {
	parseSnapshot,
	readLocalSnapshot,
	replaceLocalSnapshot,
} from "./workspace";

export async function exportLocalSnapshot() {
	return JSON.stringify(await readLocalSnapshot(), null, 2);
}

/** Accepts any snapshot schema this client can upgrade. */
export async function importLocalSnapshot(json: string) {
	await replaceLocalSnapshot(JSON.parse(json) as AnyWorkspaceSnapshot);
}

type Row = { localId: string };

/** `file`'s rows this journal does not have. */
function missing<T extends Row>(local: T[], file: T[]) {
	const known = new Set(local.map((row) => row.localId));
	return file.filter((row) => !known.has(row.localId));
}

function union(
	local: WorkspaceSnapshot,
	file: WorkspaceSnapshot,
): { snapshot: WorkspaceSnapshot; added: number } {
	const brews = missing(local.brews, file.brews);
	return {
		snapshot: {
			...local,
			beans: [...local.beans, ...missing(local.beans, file.beans)],
			machines: [...local.machines, ...missing(local.machines, file.machines)],
			recipes: [...local.recipes, ...missing(local.recipes, file.recipes)],
			brews: [...local.brews, ...brews],
		},
		added: brews.length,
	};
}

/** What a file holds, and how much of it is new here. Throws when unreadable. */
export async function inspectBackup(json: string) {
	const file = parseSnapshot(JSON.parse(json) as AnyWorkspaceSnapshot);
	const { added } = union(await readLocalSnapshot(), file);
	return { brews: file.brews.length, added };
}

/**
 * Adds a file's rows to the journal. Nothing already here changes, so adding
 * the same file twice is harmless. Returns how many brews were added.
 */
export async function addLocalSnapshot(json: string): Promise<number> {
	const file = parseSnapshot(JSON.parse(json) as AnyWorkspaceSnapshot);
	for (let attempt = 0; attempt < 3; attempt += 1) {
		const local = await readLocalSnapshot();
		const { snapshot, added } = union(local, file);
		// False when a sync or another tab wrote in between: read again.
		if (await replaceLocalSnapshot(snapshot, snapshotHash(local))) return added;
	}
	throw new Error("The journal kept changing. Try again.");
}
