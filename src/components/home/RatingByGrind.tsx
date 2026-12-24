import { useEffect, useRef, useState } from "react";

type Point = { grindSize: number | null; rating: number | null };

/**
 * Each grind setting as a ruled column: every rated brew is a faint dot and
 * the stem rises to the average, in the crema of the ledger's stars.
 * Drawn at the container's real width so the type stays at text size.
 */
export default function RatingByGrind({ points }: { points: Point[] }) {
	const box = useRef<HTMLDivElement>(null);
	const [width, setWidth] = useState(0);
	useEffect(() => {
		const element = box.current;
		if (!element) return;
		const observer = new ResizeObserver(([entry]) =>
			setWidth(Math.round(entry.contentRect.width)),
		);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);

	const byGrind = new Map<number, number[]>();
	for (const { grindSize, rating } of points) {
		if (grindSize == null || rating == null) continue;
		byGrind.set(grindSize, [...(byGrind.get(grindSize) ?? []), rating]);
	}
	const columns = [...byGrind.entries()]
		.sort(([a], [b]) => a - b)
		.map(([grind, ratings]) => ({
			grind,
			ratings,
			average: ratings.reduce((s, r) => s + r, 0) / ratings.length,
		}));

	if (columns.length === 0) {
		return (
			<div ref={box} className="w-full">
				<p className="font-sans text-sm text-ink-soft">
					Rate a few brews to see which grind tastes best.
				</p>
			</div>
		);
	}

	const height = 176;
	const top = 22;
	const bottom = height - 26;
	const left = 18;
	const right = Math.max(left, width - 10);
	const y = (rating: number) => bottom - (rating / 5) * (bottom - top);
	const step = (right - left) / columns.length;
	const x = (i: number) => left + step * (i + 0.5);
	const stride = Math.ceil(32 / step);
	const best = Math.max(...columns.map((c) => c.average));
	const summary = columns
		.map((c) => `grind ${c.grind}: ${c.average.toFixed(1)} of 5`)
		.join(", ");

	return (
		<div ref={box} className="w-full">
			{width > 0 && (
				<svg
					width={width}
					height={height}
					role="img"
					aria-label={`Average rating by grind. ${summary}`}
					className="block"
				>
					<g className="stroke-line" strokeWidth={1}>
						{[1, 2, 3, 4, 5].map((r) => (
							<path key={r} d={`M${left} ${y(r)}H${right}`} />
						))}
					</g>
					<path
						d={`M${left} ${bottom}H${right}`}
						className="stroke-line-strong"
						strokeWidth={1}
					/>
					<g className="fill-ink-faint font-data" fontSize={10}>
						{[1, 3, 5].map((r) => (
							<text key={r} x={0} y={y(r) + 3.5}>
								{r}
							</text>
						))}
					</g>
					{columns.map((column, i) => (
						<g key={column.grind}>
							<g className="fill-crema-deep dark:fill-crema" fillOpacity={0.3}>
								{column.ratings.map((rating, j) => (
									<circle
										// biome-ignore lint/suspicious/noArrayIndexKey: repeated values
										key={j}
										cx={
											x(i) +
											(j - (column.ratings.length - 1) / 2) *
												Math.min(6, step / (column.ratings.length + 2))
										}
										cy={y(rating)}
										r={2.6}
									/>
								))}
							</g>
							<path
								d={`M${x(i)} ${bottom}V${y(column.average)}`}
								className="stroke-crema-deep dark:stroke-crema"
								strokeWidth={1.5}
							/>
							<circle
								cx={x(i)}
								cy={y(column.average)}
								r={4.2}
								className="fill-crema-deep dark:fill-crema"
							/>
							{i % stride === 0 && (
								<>
									<text
										x={x(i)}
										y={y(column.average) - 9}
										textAnchor="middle"
										fontSize={10}
										className={
											column.average === best
												? "fill-foreground font-data font-semibold"
												: "fill-ink-soft font-data"
										}
									>
										{column.average.toFixed(1)}
									</text>
									<text
										x={x(i)}
										y={height - 8}
										textAnchor="middle"
										fontSize={11}
										className="fill-ink-soft font-data"
									>
										{column.grind}
									</text>
								</>
							)}
						</g>
					))}
				</svg>
			)}
		</div>
	);
}
