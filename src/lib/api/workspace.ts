import type { Table } from "dexie";
import { db } from "@/db/db";
import {
	beanBotanicValues,
	beanDesignationValues,
	beanDominantNoteValues,
	beanStatusValues,
} from "@/lib/api/schema.gen";
import { bootstrapCsrf } from "@/lib/api/auth";
import { api } from "@/lib/axios";
import { getCsrfToken } from "@/lib/csrf";
import {
	canonicalJson,
	snapshotHash,
	upgradeSnapshot,
	WORKSPACE_SCHEMA_VERSION,
	type AnyWorkspaceSnapshot,
	type WorkspaceResponse,
	type WorkspaceSnapshot,
} from "@/lib/api/snapshotSchema";
import { isBrewMethod, isRecipeMethod } from "@/lib/brewMethods";
import { pourScheduleError } from "@/lib/pourSchedule";
import { oneOf } from "@/lib/utils";
import type { Beans, SnapshotBean } from "@/types/BeanTypes";
import type { Brews, SnapshotBrew } from "@/types/BrewTypes";
import type { Machines, SnapshotMachine } from "@/types/MachineTypes";
import type { Recipes, SnapshotRecipe } from "@/types/RecipeTypes";

// Exhaustive so that a field added to the backend contract fails to compile
// here until the local snapshot carries it.
const BEAN_FIELDS: Record<keyof Omit<SnapshotBean, "localId">, true> = {
	name: true,
	rating: true,
	roastLevel: true,
	origin: true,
	region: true,
	process: true,
	variety: true,
	brand: true,
	flavors: true,
	status: true,
	dominantNote: true,
	botanic: true,
	designation: true,
	finished: true,
	bags: true,
	crest: true,
};
const MACHINE_FIELDS: Record<keyof Omit<SnapshotMachine, "localId">, true> = {
	name: true,
	brand: true,
	method: true,
	purchaseDate: true,
	model: true,
	grindRange: true,
	capacity: true,
};
const BREW_FIELDS: Record<
	keyof Omit<
		SnapshotBrew,
		"localId" | "beanLocalId" | "machineLocalId" | "recipeLocalId" | "date"
	>,
	true
> = {
	method: true,
	beanWeight: true,
	brewWeight: true,
	grindSize: true,
	overallRating: true,
	tasteScore: true,
	strengthScore: true,
	starterPours: true,
	extractionTime: true,
	flow: true,
	waterTemp: true,
	heat: true,
	notes: true,
};
const RECIPE_FIELDS: Record<
	keyof Omit<SnapshotRecipe, "localId" | "beanLocalId" | "createdAt">,
	true
> = {
	name: true,
	method: true,
	beanWeight: true,
	brewWeight: true,
	grindSize: true,
	extractionTime: true,
	waterTemp: true,
	notes: true,
	pours: true,
};

function pick<T extends object>(record: object, fields: Record<string, true>) {
	return Object.fromEntries(
		Object.keys(fields).map((field) => [
			field,
			(record as Record<string, unknown>)[field],
		]),
	) as T;
}

function localId(value: { localId?: string }, fallback: string) {
	return value.localId ?? fallback;
}

function toSnapshotBean(record: Beans): SnapshotBean {
	const bean = pick<Omit<SnapshotBean, "localId">>(record, BEAN_FIELDS);
	// Stored values predate the contract: "?" chips, "Pure origin" label.
	const designation: string = bean.designation;
	return {
		localId: localId(record, `bean:${record.id}`),
		...bean,
		region: bean.region ?? [],
		status: oneOf(beanStatusValues, bean.status, ""),
		dominantNote: oneOf(beanDominantNoteValues, bean.dominantNote, ""),
		botanic: oneOf(beanBotanicValues, bean.botanic, ""),
		designation: oneOf(
			beanDesignationValues,
			designation === "Pure origin" ? "Pure Origin" : designation,
			"",
		),
	};
}

function toSnapshotMachine(record: Machines): SnapshotMachine {
	return {
		localId: localId(record, `machine:${record.id}`),
		...pick<Omit<SnapshotMachine, "localId">>(record, MACHINE_FIELDS),
	};
}

/** Rows saved with an unreadable date still export; the epoch marks them. */
function isoDate(value: unknown) {
	const date = new Date(value as string);
	return (Number.isNaN(date.getTime()) ? new Date(0) : date).toISOString();
}

/**
 * The server rejects a whole journal over one non-numeric value. Early rows
 * and hand-made backups can hold a text or missing grind: keep the number,
 * and keep the words in the notes.
 */
function withNumbers(brew: SnapshotBrew): SnapshotBrew {
	const row = { ...brew } as Record<string, unknown>;
	const grind = row.grindSize;
	for (const field of ["beanWeight", "brewWeight", "grindSize"])
		row[field] = numberOr(row[field], 0);
	for (const field of [
		"overallRating",
		"tasteScore",
		"strengthScore",
		"waterTemp",
	])
		row[field] = numberOr(row[field], undefined);
	if (typeof grind === "string" && Number.isNaN(Number(grind.trim() || NaN)))
		row.notes = [brew.notes, grind.trim() && `Grind: ${grind.trim()}`]
			.filter(Boolean)
			.join("\n");
	return row as SnapshotBrew;
}

function numberOr<T>(value: unknown, fallback: T) {
	if (value == null || value === "") return fallback;
	const number =
		typeof value === "string" ? parseFloat(value.replace(",", ".")) : value;
	return Number.isFinite(number) ? (number as number) : fallback;
}

export function readLocalSnapshot(): Promise<WorkspaceSnapshot> {
	return db.transaction(
		"r",
		[db.Beans, db.Machines, db.Brews, db.Recipes],
		readSnapshotRecords,
	);
}

async function readSnapshotRecords(): Promise<WorkspaceSnapshot> {
	const [beans, machines, brews, recipes] = await Promise.all([
		db.Beans.toArray(),
		db.Machines.toArray(),
		db.Brews.toArray(),
		db.Recipes.toArray(),
	]);
	const ids = <T extends { id: number; localId?: string }>(
		rows: T[],
		prefix: string,
	) =>
		new Map(rows.map((row) => [row.id, localId(row, `${prefix}:${row.id}`)]));
	const beanIds = ids(beans, "bean");
	const machineIds = ids(machines, "machine");
	const recipeIds = ids(recipes, "recipe");
	const ref = (map: Map<number, string>, id: number | undefined) =>
		id === undefined ? undefined : map.get(id);
	return {
		schemaVersion: WORKSPACE_SCHEMA_VERSION,
		beans: beans.map(toSnapshotBean),
		machines: machines.map(toSnapshotMachine),
		brews: brews.map((brew: Brews) =>
			withNumbers({
				localId: localId(brew, `brew:${brew.id}`),
				beanLocalId: ref(beanIds, brew.beanId),
				machineLocalId: ref(machineIds, brew.machineId),
				recipeLocalId: ref(recipeIds, brew.recipeId),
				...pick<Omit<SnapshotBrew, "localId">>(brew, BREW_FIELDS),
				date: isoDate(brew.date),
			}),
		),
		recipes: recipes.map(
			(recipe: Recipes): SnapshotRecipe => ({
				localId: localId(recipe, `recipe:${recipe.id}`),
				beanLocalId: ref(beanIds, recipe.beanId),
				...pick<Omit<SnapshotRecipe, "localId">>(recipe, RECIPE_FIELDS),
				createdAt: isoDate(recipe.createdAt),
			}),
		),
	};
}

/** Upgrade then validate any incoming snapshot (cloud, backup, merge input). */
export function parseSnapshot(snapshot: AnyWorkspaceSnapshot) {
	const upgraded = upgradeSnapshot(snapshot);
	const repaired = Array.isArray(upgraded?.brews)
		? { ...upgraded, brews: upgraded.brews.map(withNumbers) }
		: upgraded;
	validateSnapshot(repaired);
	return repaired;
}

/** Asserts a current-schema snapshot. Upgrade older input first. */
export function validateSnapshot(snapshot: WorkspaceSnapshot) {
	if (
		snapshot?.schemaVersion !== WORKSPACE_SCHEMA_VERSION ||
		!Array.isArray(snapshot.beans) ||
		!Array.isArray(snapshot.machines) ||
		!Array.isArray(snapshot.brews) ||
		!Array.isArray(snapshot.recipes)
	) {
		throw new Error("Workspace snapshot is invalid");
	}
	const collections = [
		snapshot.beans,
		snapshot.machines,
		snapshot.brews,
		snapshot.recipes,
	];
	const [beanIds, machineIds, brewIds, recipeIds] = collections.map(
		(rows: Array<{ localId: string }>) =>
			new Set(rows.map((row) => row.localId)),
	);
	if (
		collections.some(
			(rows, index) =>
				[beanIds, machineIds, brewIds, recipeIds][index].size !== rows.length ||
				rows.some(
					(row) => typeof row.localId !== "string" || row.localId.length === 0,
				),
		)
	) {
		throw new Error("Workspace snapshot contains duplicate IDs");
	}
	if (
		!snapshot.machines.every((machine) => isBrewMethod(machine.method)) ||
		!snapshot.brews.every((brew) => isBrewMethod(brew.method)) ||
		!snapshot.recipes.every(
			(recipe) =>
				isRecipeMethod(recipe.method) &&
				typeof recipe.name === "string" &&
				recipe.name.trim().length > 0,
		)
	) {
		throw new Error("Workspace snapshot contains invalid methods");
	}
	const recipeMethods = new Map(
		snapshot.recipes.map((recipe) => [recipe.localId, recipe.method]),
	);
	for (const recipe of snapshot.recipes) {
		const scheduleError = pourScheduleError(recipe.pours, recipe.method);
		if (scheduleError) throw new Error(scheduleError);
		if (recipe.beanLocalId && !beanIds.has(recipe.beanLocalId))
			throw new Error("Workspace snapshot contains invalid relationships");
	}
	for (const brew of snapshot.brews) {
		if (
			(brew.beanLocalId && !beanIds.has(brew.beanLocalId)) ||
			(brew.machineLocalId && !machineIds.has(brew.machineLocalId)) ||
			(brew.recipeLocalId && !recipeIds.has(brew.recipeLocalId))
		) {
			throw new Error("Workspace snapshot contains invalid relationships");
		}
		if (
			brew.recipeLocalId &&
			recipeMethods.get(brew.recipeLocalId) !== brew.method
		) {
			throw new Error("Workspace snapshot brew method differs from its recipe");
		}
	}
	if (
		[
			...snapshot.brews.map((brew) => brew.date),
			...snapshot.recipes.map((recipe) => recipe.createdAt),
		].some((date) => Number.isNaN(Date.parse(date)))
	)
		throw new Error("Workspace snapshot contains invalid dates");
}

/**
 * Makes one table hold exactly `rows`. Known rows keep their Dexie id and
 * unchanged ones are not written, so open pages and forms stay valid.
 * Returns localId -> Dexie id.
 */
async function syncTable<T extends { localId: string }>(
	table: Table,
	prefix: string,
	current: T[],
	rows: T[],
	toRecord: (row: T) => object,
) {
	const stored = (await table.toArray()) as Array<{
		id: number;
		localId?: string;
	}>;
	const ids = new Map(
		stored.map((row) => [localId(row, `${prefix}:${row.id}`), row.id]),
	);
	const before = new Map(current.map((row) => [row.localId, row]));
	const incoming = new Set(rows.map((row) => row.localId));
	await table.bulkDelete(
		[...ids].filter(([key]) => !incoming.has(key)).map(([, id]) => id),
	);
	const changed = rows.filter(
		(row) =>
			!ids.has(row.localId) ||
			canonicalJson(before.get(row.localId)) !== canonicalJson(row),
	);
	const keys = (await table.bulkPut(
		changed.map((row) => {
			const id = ids.get(row.localId);
			return { ...toRecord(row), ...(id !== undefined && { id }) };
		}),
		{ allKeys: true },
	)) as number[];
	changed.forEach((row, index) => ids.set(row.localId, keys[index]));
	return ids;
}

/**
 * Makes local records match `snapshot` (upgraded and validated first),
 * remapping localId references to Dexie ids. Returns false, writing nothing,
 * when `expectedHash` no longer matches the local snapshot.
 */
export async function replaceLocalSnapshot(
	input: AnyWorkspaceSnapshot,
	expectedHash?: string,
) {
	const snapshot = parseSnapshot(input);
	return db.transaction(
		"rw",
		[db.Beans, db.Machines, db.Brews, db.Recipes],
		async () => {
			const current = await readSnapshotRecords();
			// Automatic pulls/merges must preserve edits made while a request was in flight.
			if (expectedHash !== undefined && snapshotHash(current) !== expectedHash)
				return false;
			const ref = (ids: Map<string, number>, id: string | undefined) =>
				id ? ids.get(id) : undefined;
			const beanIds = await syncTable(
				db.Beans,
				"bean",
				current.beans,
				snapshot.beans,
				(bean) => bean,
			);
			const machineIds = await syncTable(
				db.Machines,
				"machine",
				current.machines,
				snapshot.machines,
				(machine) => machine,
			);
			const recipeIds = await syncTable(
				db.Recipes,
				"recipe",
				current.recipes,
				snapshot.recipes,
				({ beanLocalId, createdAt, ...recipe }) => ({
					...recipe,
					beanId: ref(beanIds, beanLocalId),
					createdAt: new Date(createdAt),
				}),
			);
			await syncTable(
				db.Brews,
				"brew",
				current.brews,
				snapshot.brews,
				({ beanLocalId, machineLocalId, recipeLocalId, date, ...brew }) => ({
					...brew,
					date: new Date(date),
					beanId: ref(beanIds, beanLocalId),
					machineId: ref(machineIds, machineLocalId),
					recipeId: ref(recipeIds, recipeLocalId),
				}),
			);
			return true;
		},
	);
}

/** GET always yields a validated current snapshot, whatever schema the cloud sent. */
export async function getWorkspaceSnapshot(): Promise<WorkspaceResponse> {
	const response = await api.get<WorkspaceResponse>("/workspace/snapshot", {
		// A sleeping backend takes about 13 s to answer its first request.
		timeout: 20_000,
	});
	return { ...response.data, snapshot: parseSnapshot(response.data.snapshot) };
}

export async function putWorkspaceSnapshot(
	snapshot: WorkspaceSnapshot,
	expectedVersion: number,
): Promise<WorkspaceResponse> {
	validateSnapshot(snapshot);
	// Without a token the server refuses only after receiving the whole journal.
	if (!getCsrfToken()) await bootstrapCsrf();
	const response = await api.put<WorkspaceResponse>(
		"/workspace/snapshot",
		snapshot,
		{
			headers: { "If-Match": String(expectedVersion) },
			// Covers the upload too: a big journal on a slow link needs the time.
			timeout: 30_000,
		},
	);
	// The cloud echoes what it stored; upgrade only, a validation failure here
	// would misreport a push that succeeded.
	return {
		...response.data,
		snapshot: upgradeSnapshot(response.data.snapshot),
	};
}
