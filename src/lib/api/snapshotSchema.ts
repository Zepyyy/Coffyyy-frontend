import type { components } from "@/lib/api/schema.gen";
import { methodFromMachineType } from "@/lib/brewMethods";
import { splitOrigin } from "@/lib/origins";
import type { SnapshotBean } from "@/types/BeanTypes";
import type { BrewMethod, SnapshotBrew } from "@/types/BrewTypes";
import type { SnapshotMachine } from "@/types/MachineTypes";
import type { SnapshotRecipe } from "@/types/RecipeTypes";

export type WorkspaceSnapshot = components["schemas"]["Snapshot"];
export type WorkspaceResponse = components["schemas"]["SnapshotResponse"];

/** Before schema 4, `origin` mixed countries and regions; bags came with it. */
type UnsplitBean = Omit<SnapshotBean, "region" | "bags" | "crest">;

/** Schema 1: machines had free-text `type`, brews had `espressoWeight`, no recipes. */
export type WorkspaceSnapshotV1 = {
	schemaVersion: 1;
	beans: UnsplitBean[];
	machines: Array<Omit<SnapshotMachine, "method"> & { type?: string }>;
	brews: Array<
		Omit<
			SnapshotBrew,
			"method" | "brewWeight" | "recipeLocalId" | "waterTemp" | "heat" | "notes"
		> & { espressoWeight?: number }
	>;
};
/** Schema 2 introduced recipes without timed pours. */
export type WorkspaceSnapshotV2 = Omit<
	WorkspaceSnapshotV3,
	"schemaVersion" | "recipes"
> & {
	schemaVersion: 2;
	recipes: Omit<SnapshotRecipe, "pours">[];
};
/** Schema 4: a bean could not choose what its bag wears. */
export type WorkspaceSnapshotV4 = Omit<
	WorkspaceSnapshot,
	"schemaVersion" | "beans"
> & {
	schemaVersion: 4;
	beans: Omit<SnapshotBean, "crest">[];
};
export type WorkspaceSnapshotV3 = Omit<
	WorkspaceSnapshot,
	"schemaVersion" | "beans"
> & {
	schemaVersion: 3;
	beans: UnsplitBean[];
};
/** Any snapshot this client can read: old backups, stored merge bases, cloud. */
export type AnyWorkspaceSnapshot =
	| WorkspaceSnapshot
	| WorkspaceSnapshotV4
	| WorkspaceSnapshotV3
	| WorkspaceSnapshotV2
	| WorkspaceSnapshotV1;
export const WORKSPACE_SCHEMA_VERSION = 5;

const asArray = <T>(value: T[] | undefined): T[] =>
	Array.isArray(value) ? value : [];

/**
 * Pure, non-destructive upgrade (mirrors the backend). V1 maps legacy
 * methods and weights, V2 recipes stay flat because pours are optional, and
 * up to V3 regions are split out of `origin`. V4 only lacks optional crests.
 */
export function upgradeSnapshot(
	snapshot: AnyWorkspaceSnapshot,
): WorkspaceSnapshot {
	if (snapshot?.schemaVersion === 1) return withRegions(upgradeV1(snapshot));
	if (snapshot?.schemaVersion === 2 || snapshot?.schemaVersion === 3)
		return withRegions(snapshot);
	if (snapshot?.schemaVersion === 4)
		return { ...snapshot, schemaVersion: WORKSPACE_SCHEMA_VERSION };
	return snapshot as WorkspaceSnapshot;
}

function withRegions(
	snapshot: WorkspaceSnapshotV2 | WorkspaceSnapshotV3,
): WorkspaceSnapshot {
	return {
		...snapshot,
		schemaVersion: WORKSPACE_SCHEMA_VERSION,
		// Anything but a list is left for validation to report.
		beans: Array.isArray(snapshot.beans)
			? snapshot.beans.map(
					(bean) =>
						(Array.isArray(bean?.origin)
							? { ...bean, ...splitOrigin(bean.origin) }
							: bean) as SnapshotBean,
				)
			: snapshot.beans,
	};
}

function upgradeV1(snapshot: WorkspaceSnapshotV1): WorkspaceSnapshotV3 {
	const methods = new Map<string, BrewMethod>();
	const machines = asArray(snapshot.machines).map(({ type, ...machine }) => {
		const method = methodFromMachineType(type);
		methods.set(machine.localId, method);
		return { ...machine, method };
	});
	return {
		...snapshot,
		schemaVersion: 3,
		machines,
		brews: asArray(snapshot.brews).map(({ espressoWeight, ...brew }) => ({
			...brew,
			method:
				(brew.machineLocalId && methods.get(brew.machineLocalId)) || "espresso",
			brewWeight: espressoWeight as number,
		})),
		recipes: [],
	};
}

/** Key-order independent JSON, so JSONB round-trips compare equal. */
export function canonicalJson(value: unknown): string {
	return JSON.stringify(value, (_key, entry: unknown) =>
		entry && typeof entry === "object" && !Array.isArray(entry)
			? Object.fromEntries(
					Object.entries(entry).sort(([a], [b]) => a.localeCompare(b)),
				)
			: entry,
	);
}

export function snapshotHash(snapshot: WorkspaceSnapshot) {
	const sorted = <T extends { localId: string }>(rows: T[]) =>
		[...rows].sort((a, b) => a.localId.localeCompare(b.localId));
	return canonicalJson({
		...snapshot,
		beans: sorted(snapshot.beans),
		machines: sorted(snapshot.machines),
		brews: sorted(snapshot.brews),
		recipes: sorted(snapshot.recipes),
	});
}
