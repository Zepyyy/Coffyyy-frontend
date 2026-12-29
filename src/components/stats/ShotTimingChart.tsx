import { useEffect, useRef, useState } from "react";
import type { ShotTiming } from "@/lib/journalStats";
import { formatExtractionTime } from "@/lib/utils";

const HEIGHT = 208;
const TOP = 12;
const BOTTOM = HEIGHT - 28;
const LEFT = 22;
const DOT = 5;

/**
 * Every timed shot: how long it ran against its rating. The band is where
 * the good ones fell. Drawn at the container's real width, so type stays at
 * text size.
 */
export default function ShotTimingChart({ timing }: { timing: ShotTiming }) {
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

	const { shots, good } = timing;
	const longest = Math.max(...shots.map(({ seconds }) => seconds));
	const step = longest > 60 ? 20 : 10;
	const end = Math.max(40, Math.ceil((longest + 1) / step) * step);
	const right = Math.max(LEFT, width - DOT - 2);
	const x = (seconds: number) => LEFT + (seconds / end) * (right - LEFT);
	const y = (rating: number) => BOTTOM - ((rating - 0.5) / 5) * (BOTTOM - TOP);
	const ticks = Array.from({ length: end / step + 1 }, (_, i) => i * step);
	const seen = new Map<string, number>();

	return (
		<div ref={box} className="w-full">
			{width > 0 && (
				<svg
					width={width}
					height={HEIGHT}
					role="img"
					aria-label={`Rating by shot time, ${shots.length} shots. The ${good.count} rated 4 stars or more ran ${good.min} to ${good.max} seconds.`}
					className="block overflow-visible"
				>
					<rect
						x={x(good.min) - DOT - 3}
						y={TOP}
						width={x(good.max) - x(good.min) + 2 * (DOT + 3)}
						height={BOTTOM - TOP}
						className="fill-dye-tint"
					/>
					<g className="stroke-line" strokeWidth={1}>
						{[1, 2, 3, 4, 5].map((rating) => (
							<path key={rating} d={`M${LEFT} ${y(rating)}H${right}`} />
						))}
					</g>
					<path
						d={`M${LEFT} ${BOTTOM}H${right}`}
						className="stroke-line-strong"
						strokeWidth={1}
					/>
					<g className="fill-ink-soft font-data" fontSize={13}>
						{[1, 2, 3, 4, 5].map((rating) => (
							<text key={rating} x={0} y={y(rating) + 4.5}>
								{rating}
							</text>
						))}
						{ticks.map((seconds) => (
							<text
								key={seconds}
								x={x(seconds)}
								y={HEIGHT - 8}
								textAnchor={
									seconds === 0 ? "start" : seconds === end ? "end" : "middle"
								}
							>
								{seconds === end ? `${seconds} s` : seconds}
							</text>
						))}
					</g>
					{shots.map(({ brew, seconds }) => {
						// Equal shots stack upwards instead of hiding each other.
						const key = `${Math.round(seconds)}:${brew.overallRating}`;
						const nth = seen.get(key) ?? 0;
						seen.set(key, nth + 1);
						return (
							<circle
								key={brew.id}
								cx={x(seconds)}
								cy={y(brew.overallRating) - Math.min(nth, 3) * 6}
								r={DOT}
								className="fill-dye-deep stroke-paper"
								strokeWidth={1}
								fillOpacity={brew.overallRating >= 4 ? 1 : 0.45}
							>
								<title>
									{`${brew.overallRating}★ · ${formatExtractionTime(brew.extractionTime)} · grind ${brew.grindSize}`}
								</title>
							</circle>
						);
					})}
				</svg>
			)}
		</div>
	);
}
