import { useLiveQuery } from "dexie-react-hooks";
import * as beanStatsApi from "@/lib/data";

/** One bean; undefined while loading, null when missing. */
export const useBean = (beanId: number | undefined) =>
	useLiveQuery(
		async () => (await beanStatsApi.getBean(beanId)) ?? null,
		[beanId],
	);

/** Undefined while loading, for screens that say something about an empty shelf. */
export const useLoadedBeans = () =>
	useLiveQuery(() => beanStatsApi.getAllBeans(), []);

export const useAllBeans = () => useLoadedBeans() ?? [];

export const useBeanSuggestions = () => {
	return (
		useLiveQuery(() => beanStatsApi.getBeanSuggestions(), []) ?? {
			brands: [""],
			origins: [""],
			regions: [""],
			processes: [""],
			flavors: [""],
			varieties: [""],
		}
	);
};
