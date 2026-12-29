import { useLiveQuery } from "dexie-react-hooks";
import { getJournalStats } from "@/lib/data";

/** Undefined while loading, null for a journal without brews. */
export const useJournalStats = () => useLiveQuery(() => getJournalStats(), []);
