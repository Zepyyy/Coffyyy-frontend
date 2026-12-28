import { db } from "@/db/db";
import type { BeanSuggestions, Beans } from "@/types/BeanTypes";
import { uniqueSorted } from "./utils";

export async function getBean(
	beanId: number | undefined,
): Promise<Beans | undefined> {
	if (!beanId) return undefined;
	const bean = await db.Beans.get(beanId);
	return bean;
}

export async function getAllBeans(): Promise<Array<Beans>> {
	return db.Beans.toArray();
}

export async function getBeanSuggestions(): Promise<BeanSuggestions> {
	const beans = await getAllBeans();
	const extract = (field: keyof Beans) =>
		beans
			.map((b) => b[field])
			.filter((v): v is string => typeof v === "string");

	const extractArray = (field: keyof Beans) =>
		beans
			.map((b) => b[field])
			.filter((v): v is string[] => Array.isArray(v))
			.flat();

	return {
		brands: uniqueSorted(extract("brand")),
		origins: uniqueSorted(extractArray("origin")),
		regions: uniqueSorted(extractArray("region")),
		processes: uniqueSorted(extractArray("process")),
		varieties: uniqueSorted(extractArray("variety")),
		flavors: uniqueSorted(extractArray("flavors")),
	};
}
