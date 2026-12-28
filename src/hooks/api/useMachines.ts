import { useLiveQuery } from "dexie-react-hooks";
import * as machineStatsApi from "@/lib/data";

/** Undefined while loading, for screens that say something about an empty counter. */
export const useLoadedMachines = () =>
	useLiveQuery(() => machineStatsApi.getAllMachines(), []);

export const useAllMachines = () => useLoadedMachines() ?? [];

export const useMachineSuggestions = () => {
	return (
		useLiveQuery(() => machineStatsApi.getMachineSuggestions(), []) ?? {
			brands: [""],
			models: [""],
			grindRanges: [""],
			capacities: [""],
		}
	);
};

/** Brews logged with a Brewer; its method is locked when > 0. */
export const useMachineBrewCount = (machineId: number | undefined) => {
	return useLiveQuery(
		() => machineStatsApi.getMachineBrewCount(machineId),
		[machineId],
	);
};

/** One Brewer; undefined while loading, null when missing. */
export const useMachine = (machineId: number | undefined) => {
	return useLiveQuery(
		async () =>
			machineId
				? ((await machineStatsApi.getAllMachines()).find(
						(m) => m.id === machineId,
					) ?? null)
				: null,
		[machineId],
	);
};
