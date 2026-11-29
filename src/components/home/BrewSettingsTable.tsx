import { methodConfig } from "@/lib/brewMethods";
import { cn } from "@/lib/utils";
import type { BrewMethod } from "@/types/BrewTypes";
import type { SettingsRow } from "./settingsRows";

const grams = (value: number | null) =>
	value == null ? null : `${Number(value.toFixed(1))}g`;

/**
 * Brew settings as one aligned table, columns named once. Wide screens read
 * across (one row per brew); phones read down (one column per brew). The
 * ratio is written in the method's ink.
 */
export default function BrewSettingsTable({
	method,
	rows,
	withRating = false,
}: {
	method: BrewMethod;
	rows: SettingsRow[];
	withRating?: boolean;
}) {
	const config = methodConfig(method);
	const fields: Array<{
		name: string;
		value: (row: SettingsRow) => string | null;
		ink?: boolean;
	}> = [
		{ name: "Grind", value: (r) => r.grind },
		{ name: "Dose", value: (r) => grams(r.dose) },
		{ name: config.brewWeight.label, value: (r) => grams(r.out) },
		{
			name: "Ratio",
			value: (r) =>
				r.ratio == null ? null : `1:${Number(r.ratio.toFixed(1))}`,
			ink: true,
		},
		{ name: config.time.label, value: (r) => r.time },
		...(config.flow
			? [{ name: "Flow", value: (r: SettingsRow) => r.extra }]
			: config.waterTemp
				? [{ name: "Temp", value: (r: SettingsRow) => r.extra }]
				: config.heat
					? [{ name: "Heat", value: (r: SettingsRow) => r.extra }]
					: []),
		...(withRating
			? [
					{
						name: "Rating",
						value: (r: SettingsRow) =>
							r.rating == null ? null : r.rating.toFixed(1),
					},
				]
			: []),
	];
	const cell = (row: SettingsRow, field: (typeof fields)[number]) => (
		<span
			className={cn(
				field.ink && "method-ink",
				row.emphasis ? "font-semibold text-foreground" : "text-foreground/85",
			)}
		>
			{field.value(row) ?? <span className="text-ink-faint">—</span>}
		</span>
	);
	const head = "pb-1.5 text-left font-normal eyebrow";

	return (
		<div className={cn("method-" + method, "font-data text-[13px]")}>
			<table className="hidden w-full table-fixed sm:table">
				<thead>
					<tr>
						<th className={cn(head, "w-24")}>
							<span className="sr-only">Brew</span>
						</th>
						{fields.map((field) => (
							<th key={field.name} scope="col" className={head}>
								{field.name}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map((row) => (
						<tr key={row.label} className="border-t border-line/70">
							<th scope="row" className="py-2 text-left font-normal eyebrow">
								{row.label}
							</th>
							{fields.map((field) => (
								<td key={field.name} className="py-2 tabular-nums">
									{cell(row, field)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
			<table className="w-full sm:hidden">
				<thead>
					<tr>
						<th className={head}>
							<span className="sr-only">Setting</span>
						</th>
						{rows.map((row) => (
							<th key={row.label} scope="col" className={head}>
								{row.label}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{fields.map((field) => (
						<tr key={field.name} className="border-t border-line/70">
							<th scope="row" className="py-1.5 text-left font-normal eyebrow">
								{field.name}
							</th>
							{rows.map((row) => (
								<td key={row.label} className="py-1.5 tabular-nums">
									{cell(row, field)}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	);
}
