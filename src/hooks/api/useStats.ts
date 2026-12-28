import { useLiveQuery } from "dexie-react-hooks";
import * as statsApi from "@/lib/api/stats";
import type { BrewMethod } from "@/types/BrewTypes";

/**
 * Insights for `(beanId, method)`. Without a method (or one the bean has no
 * brews in) the bean's most recent method is used; read `insights.method`.
 */
export const useBeanBrewInsights = (
	beanId: number | undefined,
	method?: BrewMethod,
) => {
	return useLiveQuery(
		() => statsApi.getBeanBrewInsights(beanId, method),
		[beanId, method],
	);
};

/** Methods with at least one brew in the whole journal. */
export const useBrewMethodsInUse = () => {
	return useLiveQuery(() => statsApi.getBrewMethodsInUse(), []) ?? [];
};

export const useBrewCountForBeanId = (
	beanId: number | undefined,
	method?: BrewMethod,
) => {
	return (
		useLiveQuery(
			() => statsApi.getBrewCountForBeanId(beanId, method),
			[beanId, method],
		) ?? 0
	);
};

export const useBeanDialInStates = () => {
	return useLiveQuery(() => statsApi.getBeanDialInStates(), []) ?? [];
};
