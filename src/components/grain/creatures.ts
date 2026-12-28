/**
 * Every background the owner can pick, in picker order.
 * Kept apart from the scenes so the header stays light.
 */
export type Background = {
	id: string;
	name: string;
};

export type PanoramaId = "canopy" | "rain";
export function isPanorama(id: string): id is PanoramaId {
	return id === "canopy" || id === "rain";
}

export const BACKGROUNDS: readonly Background[] = [
	{ id: "canopy", name: "Cloud forest" },
	{ id: "rain", name: "Kyoto rain" },
	{ id: "cherry", name: "Coffee branch" },
	{ id: "bloom", name: "Bloom" },
	{ id: "dandelion", name: "Dandelion" },
	{ id: "moonflower", name: "Passionflower" },
	{ id: "koi", name: "Koi" },
];

/** First visit, and any saved pick that no longer exists. */
export const DEFAULT_BACKGROUND = "canopy";
