import { flowLabel } from "@/lib/brewFormat";
import { methodConfig } from "@/lib/brewMethods";
import { formatExtractionTime } from "@/lib/utils";
import type { BeanBrewParameterSummary, Brews } from "@/types/BrewTypes";

export type SettingsRow = {
	label: string;
	grind: string | null;
	dose: number | null;
	out: number | null;
	ratio: number | null;
	time: string | null;
	extra: string | null;
	rating?: number | null;
	/** The row to follow: set in full ink weight. */
	emphasis?: boolean;
};

export function rowFromBrew(label: string, brew: Brews): SettingsRow {
	const config = methodConfig(brew.method);
	return {
		label,
		grind: brew.grindSize ? String(brew.grindSize) : null,
		// 0 is how a weight nobody measured is stored.
		dose: brew.beanWeight || null,
		out: brew.brewWeight || null,
		ratio:
			brew.beanWeight && brew.brewWeight
				? brew.brewWeight / brew.beanWeight
				: null,
		time: formatExtractionTime(brew.extractionTime),
		extra: config.flow
			? (flowLabel(brew.flow)?.toLowerCase() ?? null)
			: config.waterTemp
				? brew.waterTemp == null
					? null
					: `${brew.waterTemp}°C`
				: (brew.heat ?? null),
		rating: brew.overallRating ?? null,
	};
}

export function rowFromSummary(
	label: string,
	summary: BeanBrewParameterSummary,
	emphasis = false,
): SettingsRow {
	const config = methodConfig(summary.method);
	return {
		label,
		grind: summary.grindSize === "—" ? null : summary.grindSize,
		dose: summary.beanWeight,
		out: summary.brewWeight,
		ratio: summary.ratio,
		time: summary.extractionTime,
		extra: config.flow
			? summary._flow === "—"
				? null
				: summary._flow
			: config.waterTemp
				? summary.waterTemp == null
					? null
					: `${Math.round(summary.waterTemp)}°C`
				: summary.heat,
		rating: summary._rating,
		emphasis,
	};
}
