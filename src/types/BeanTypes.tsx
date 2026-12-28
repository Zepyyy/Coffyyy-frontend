import type { components } from "@/lib/api/schema.gen";

export type SnapshotBean = components["schemas"]["Bean"];

// Local row: the snapshot contract plus the Dexie primary key.
export type Beans = Omit<SnapshotBean, "localId"> & {
	id: number;
	localId?: string;
};
export type BeanCardProps = {
	id: number;
	name: string;
	origin: string[];
	region?: string[];
	dominantNote: Beans["dominantNote"];
	process?: string[];
	roastLevel?: number;
	variety?: string[];
	status?: Beans["status"];
};

export type BeanForm = {
	name: string;
	brand: string;
	roastLevel: string;
	process: string[];
	botanic: string;
	designation: string;
	origin: string[];
	region: string[];
	/** "2026-12-14", or "" when the bag does not say. */
	roastedOn: string;
	variety: string[];
	dominantNote: string;
	flavors: string[];
};

export type BeanSuggestions = {
	processes: Array<string>;
	brands: Array<string>;
	origins: Array<string>;
	regions: Array<string>;
	varieties: Array<string>;
	flavors: Array<string>;
};
