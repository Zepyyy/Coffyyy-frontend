import { useLiveQuery } from "dexie-react-hooks";
import * as beanStatsApi from "@/lib/data";

export const useBean = (beanId: number | undefined) => {
	return (
		useLiveQuery(() => beanStatsApi.getBean(beanId), [beanId]) ?? undefined
	);
};
export const useAllBeans = () => {
	return useLiveQuery(() => beanStatsApi.getAllBeans(), []) ?? [];
};

export const useBeanSuggestions = () => {
	return (
		useLiveQuery(() => beanStatsApi.getBeanSuggestions(), []) ?? {
			brands: [""],
			origins: [""],
			processes: [""],
			flavors: [""],
			varieties: [""],
		}
	);
};
