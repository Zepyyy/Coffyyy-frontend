import { describe, expect, it } from "vitest";
import { snapshotHash, type WorkspaceSnapshot } from "@/lib/api/snapshotSchema";
import { planSync } from "./plan";
import type { Enrollment } from "./types";

function journal(...brews: Array<[id: string, rating?: number]>) {
	return {
		schemaVersion: 3,
		beans: [],
		machines: [],
		recipes: [],
		brews: brews.map(([localId, overallRating]) => ({
			localId,
			method: "espresso",
			beanWeight: 18,
			brewWeight: 36,
			grindSize: 8,
			overallRating,
			date: "2026-12-01T08:00:00.000Z",
		})),
	} satisfies WorkspaceSnapshot as WorkspaceSnapshot;
}

function enrollment(
	base: WorkspaceSnapshot | undefined,
	changes: Partial<Enrollment> = {},
): Enrollment {
	return {
		id: "current",
		workspaceId: 1,
		syncCode: "code",
		paused: false,
		cloudVersion: 4,
		lastSyncedHash: base ? snapshotHash(base) : "",
		baseSnapshot: base,
		updatedAt: 0,
		...changes,
	};
}

const cloud = (snapshot: WorkspaceSnapshot, version = 5) => ({
	version,
	snapshot,
	updatedAt: "",
});

describe("sync plan", () => {
	const base = journal(["a"]);

	it("pulls cloud changes and pushes local ones", () => {
		const changed = journal(["a"], ["b"]);
		expect(planSync(base, cloud(changed), enrollment(base)).action).toBe(
			"pull",
		);
		expect(planSync(changed, cloud(base, 4), enrollment(base)).action).toBe(
			"push",
		);
	});

	it("merges independent changes, and asks when the same brew differs", () => {
		const plan = planSync(
			journal(["a"], ["here"]),
			cloud(journal(["a"], ["there"])),
			enrollment(base),
		);
		expect(plan).toMatchObject({ action: "merge" });
		expect(
			planSync(journal(["a", 2]), cloud(journal(["a", 5])), enrollment(base)),
		).toEqual({ action: "conflict" });
	});

	it("never lets an empty browser compete with the cloud journal", () => {
		const unseen = enrollment(undefined, { cloudVersion: 0 });
		expect(planSync(journal(), cloud(base), unseen).action).toBe("pull");
		expect(planSync(journal(["x"]), cloud(base), unseen).action).toBe(
			"conflict",
		);
	});

	it("still replaces local rows after a failed first download, keeping newer brews", () => {
		const replaced = journal(["old"]);
		const paired = enrollment(replaced, { cloudVersion: -1 });
		expect(planSync(replaced, cloud(base, 0), paired).action).toBe("pull");
		const plan = planSync(journal(["old"], ["new"]), cloud(base), paired);
		if (plan.action !== "merge") throw new Error(plan.action);
		expect(plan.snapshot.brews.map((brew) => brew.localId)).toEqual([
			"a",
			"new",
		]);
	});

	it("does not ask to choose between identical copies", () => {
		expect(planSync(base, cloud(base), enrollment(undefined)).action).toBe(
			"pull",
		);
	});

	it("recognises its own upload when the answer was lost", () => {
		const sent = journal(["a"], ["b"]);
		const rated = journal(["a"], ["b", 5]);
		expect(planSync(rated, cloud(sent), enrollment(base)).action).toBe(
			"conflict",
		);
		const plan = planSync(
			rated,
			cloud(sent),
			enrollment(base, { sentHash: snapshotHash(sent) }),
		);
		expect(plan).toMatchObject({ action: "merge", snapshot: rated });
	});
});
