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
