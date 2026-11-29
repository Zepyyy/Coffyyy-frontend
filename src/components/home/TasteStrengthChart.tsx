import { strengthLabel, tasteLabel } from "@/lib/brewFormat";

type ChartData = {
	taste: number | null;
	strength: number | null;
	rating?: number | null;
};

const SIZE = 220;
const PAD = 34;
const SPAN = SIZE - PAD * 2;
const C = SIZE / 2;
const at = (value: number) =>
	(Math.max(-5, Math.min(5, value)) / 5) * (SPAN / 2);

/**
 * The brewing compass at full size: the same instrument as the ledger's
 * tiny taste mark. Left sour, right bitter, up strong, down weak, the ring
 * at the centre is balanced. Older brews fade; the ringed dot is the average.
 */
export default function TasteStrengthChart({
	ChartData,
	current,
	className,
}: {
	ChartData: ChartData[];
	/** One cup being rated: a dot, or a line while only one axis is set. */
	current?: { taste: number | null; strength: number | null };
	className?: string;
}) {
	const points = ChartData.filter(
		(p): p is ChartData & { taste: number; strength: number } =>
			p.taste != null && p.strength != null,
	);
	const average =
		points.length > 0
			? {
					taste: points.reduce((s, p) => s + p.taste, 0) / points.length,
					strength: points.reduce((s, p) => s + p.strength, 0) / points.length,
				}
			: null;
	const label = current
		? [tasteLabel(current.taste), strengthLabel(current.strength)]
				.filter(Boolean)
				.join(", ") || "Not rated yet"
		: average
			? `Average of ${points.length} brews: ${[
					tasteLabel(Math.round(average.taste)),
					strengthLabel(Math.round(average.strength)),
				]
					.filter(Boolean)
					.join(", ")}`
			: "No taste notes yet";
	const ticks = [-4, -3, -2, -1, 1, 2, 3, 4];
	const axisLabel = {
		className: "fill-ink-faint font-data uppercase",
		fontSize: 11,
		letterSpacing: "0.12em",
	};

	return (
		<svg
			viewBox={`-30 0 ${SIZE + 60} ${SIZE}`}
			className={className ?? "mx-auto block w-full max-w-[17rem]"}
			role="img"
			aria-label={label}
		>
			<title>{label}</title>
			<g className="stroke-line-strong" strokeWidth={1} fill="none">
				<path d={`M${C} ${PAD}V${SIZE - PAD}M${PAD} ${C}H${SIZE - PAD}`} />
				{ticks.map((t) => (
					<path
						key={t}
						d={`M${C + at(t)} ${C - 3}v6M${C - 3} ${C - at(t)}h6`}
					/>
				))}
				<circle cx={C} cy={C} r={at(1)} />
			</g>
			<text x={PAD - 6} y={C + 3} textAnchor="end" {...axisLabel}>
				Sour
			</text>
			<text x={SIZE - PAD + 6} y={C + 3} {...axisLabel}>
				Bitter
			</text>
			<text x={C} y={PAD - 9} textAnchor="middle" {...axisLabel}>
				Strong
			</text>
			<text x={C} y={SIZE - PAD + 16} textAnchor="middle" {...axisLabel}>
				Weak
			</text>
			<g className="fill-crema-deep dark:fill-crema">
				{points.map((p, i) => (
					<circle
						// biome-ignore lint/suspicious/noArrayIndexKey: ordered by date
						key={i}
						cx={C + at(p.taste)}
						cy={C - at(p.strength)}
						r={3.4}
						fillOpacity={0.22 + (i / Math.max(points.length - 1, 1)) * 0.45}
					/>
				))}
			</g>
			{average && (
				<g className="stroke-crema-deep dark:stroke-crema">
					<circle
						cx={C + at(average.taste)}
						cy={C - at(average.strength)}
						r={8}
						fill="none"
						strokeWidth={1.4}
					/>
					<circle
						cx={C + at(average.taste)}
						cy={C - at(average.strength)}
						r={3.6}
						className="fill-crema-deep dark:fill-crema"
						stroke="none"
					/>
				</g>
			)}
			{current && (
				<g className="fill-crema-deep stroke-crema-deep dark:fill-crema dark:stroke-crema">
					{current.taste != null && current.strength != null ? (
						<>
							<circle
								cx={C + at(current.taste)}
								cy={C - at(current.strength)}
								r={8}
								fill="none"
								strokeWidth={1.4}
							/>
							<circle
								cx={C + at(current.taste)}
								cy={C - at(current.strength)}
								r={3.6}
								stroke="none"
							/>
						</>
					) : current.taste != null ? (
						<path
							d={`M${C + at(current.taste)} ${PAD + 12}V${SIZE - PAD - 12}`}
							strokeWidth={2}
							strokeLinecap="round"
						/>
					) : current.strength != null ? (
						<path
							d={`M${PAD + 12} ${C - at(current.strength)}H${SIZE - PAD - 12}`}
							strokeWidth={2}
							strokeLinecap="round"
						/>
					) : null}
				</g>
			)}
		</svg>
	);
}
