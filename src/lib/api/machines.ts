import { db } from "@/db/db";
import type { MachineSuggestions, Machines } from "@/types/MachineTypes";
import { uniqueSorted } from "./utils";

export async function getAllMachines(): Promise<Array<Machines>> {
	return db.Machines.toArray();
}

/** Brews logged with this Brewer; its method is editable only while 0. */
export async function getMachineBrewCount(
	machineId: number | undefined,
): Promise<number> {
	if (!machineId) return 0;
	return db.Brews.where("machineId").equals(machineId).count();
}

export async function getMachineSuggestions(): Promise<MachineSuggestions> {
	const machines = await getAllMachines();
	const extract = (field: keyof Machines) =>
		machines
			.map((m) => m[field])
			.filter((v): v is string => typeof v === "string");

	return {
		brands: uniqueSorted(extract("brand")),
		models: uniqueSorted(extract("model")),
		grindRanges: uniqueSorted(extract("grindRange")),
		capacities: uniqueSorted(extract("capacity")),
	};
}
