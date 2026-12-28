import { useLiveQuery } from "dexie-react-hooks";
import { countCupsIn, getRecap } from "@/lib/data";

/** Undefined while loading, null for a year without brews. */
export const useRecap = (year: number) =>
	useLiveQuery(() => getRecap(year), [year]);

/** Zero while loading, and when there is no year to ask about. */
export const useCupsIn = (year: number | null) =>
	useLiveQuery(async () => (year == null ? 0 : countCupsIn(year)), [year]) ?? 0;
