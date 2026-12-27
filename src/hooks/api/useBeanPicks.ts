import { useLiveQuery } from "dexie-react-hooks";
import { getBeanBrewInsights, getBeanPicks } from "@/lib/data";
import type { BrewMethod } from "@/types/BrewTypes";

/** Beans ranked for the preferred method, else the latest brew's. Undefined while loading. */
export const useBeanPicks = (preferred: BrewMethod | undefined) =>
	useLiveQuery(() => getBeanPicks(preferred), [preferred]);

/**
 * One bean's insights tagged with the bean they answer. While another bean
 * loads, the previous answer stays so the page keeps its height.
 */
export const useShelfInsights = (
	beanId: number | undefined,
	method: BrewMethod | undefined,
) =>
	useLiveQuery(
		async () => ({
			beanId,
			insights: await getBeanBrewInsights(beanId, method),
		}),
		[beanId, method],
	);
