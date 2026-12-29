import type { Side } from "@/looks/looks";
import type { Threads } from "./whitework";

/** What an ornament is made on: the page, or the look's cloth. */
export type Ground = "page" | "cloth";

const EMERALD: Threads["emerald"] = ["#0a5c45", "#0f9169", "#63d3aa"];
/** On white the thread shows only by its shadow. */
export const THREADS: Record<Ground, Record<Side, Threads>> = {
	page: {
		light: { white: ["#bcbbc9", "#ebebf0", "#ffffff"], emerald: EMERALD },
		dark: {
			white: ["#15111f", "#5d5872", "#8f8aa6"],
			emerald: ["#05291f", "#12936a", "#6fe0b6"],
		},
	},
	cloth: {
		light: { white: ["#a99fd0", "#f4f2fb", "#ffffff"], emerald: EMERALD },
		dark: {
			white: ["#231b3b", "#b5afcb", "#efecf8"],
			emerald: ["#05291f", "#149c71", "#7be6be"],
		},
	},
};
/** The same cloths once the bird has been: green leaves, violet lavender. */
export const DYED: Record<Ground, Record<Side, Threads>> = {
	page: {
		light: {
			...THREADS.page.light,
			green: ["#0b5a45", "#3aa583", "#a2e3cb"],
			violet: ["#5f4a93", "#a68fd8", "#ddd0f7"],
		},
		dark: {
			...THREADS.page.dark,
			white: ["#15111f", "#b5afcb", "#efecf8"],
			green: ["#05291f", "#16805f", "#58c79f"],
			violet: ["#2a1f49", "#8d77c4", "#cdbdf0"],
		},
	},
	cloth: {
		light: {
			...THREADS.cloth.light,
			green: ["#0c5442", "#23936f", "#8bdcbd"],
			violet: ["#4c3589", "#7f62c4", "#c9b6f2"],
		},
		dark: {
			...THREADS.cloth.dark,
			green: ["#0a2f28", "#1c9470", "#74dab4"],
			violet: ["#231b3b", "#a58ce0", "#ddd0fa"],
		},
	},
};
