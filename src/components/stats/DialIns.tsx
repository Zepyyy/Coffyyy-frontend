import { useState } from "react";
import { Link } from "react-router";
import { MethodIcon } from "@/components/method/MethodMarks";
import CupSquare from "@/components/ui/CupSquare";
import { formatExtractionTime } from "@/lib/utils";
import type { DialIn } from "@/lib/journalStats";
import { verdictOption } from "@/lib/verdict";

const FIRST = 8;

function progress({ firstGood, gramsToGood, cups }: DialIn) {
	if (firstGood === 1) return "4★ or better on the first cup";
	if (firstGood != null)
		return [
			`4★ or better by cup ${firstGood}`,
			gramsToGood != null && `${Math.round(gramsToGood)} g in`,
		]
			.filter(Boolean)
			.join(", ");
	return cups.some(({ overallRating }) => overallRating != null)
		? `No 4★ yet after ${cups.length} ${cups.length === 1 ? "cup" : "cups"}`
		: "Not rated yet";
}

function Row({ dialIn }: { dialIn: DialIn }) {
	const { bean, method, cups, best, next, rethink } = dialIn;
	return (
		<li className="grid gap-x-8 gap-y-2.5 py-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-center">
			<div className="flex min-w-0 items-start gap-3">
				<MethodIcon method={method} className="mt-1 size-6 shrink-0" />
				<div className="min-w-0">
					<Link
						to={`/beans/${bean.id}?method=${method}`}
						className="group break-words font-display text-xl font-semibold leading-snug text-foreground"
					>
						<span className="word-link plain">{bean.name}</span>
					</Link>
					<p className="text-[15px] text-ink-soft">{progress(dialIn)}</p>
				</div>
			</div>
			<div className="min-w-0 space-y-1.5 pl-9 md:pl-0">
				<ol className="flex flex-wrap gap-0.5">
					{cups.map((brew) => (
						<li key={brew.id}>
							<CupSquare brew={brew} bean={bean} />
						</li>
					))}
				</ol>
				{best && best.overallRating >= 4 && (
					<p className="text-sm text-ink-soft">
						Best: {best.overallRating}★ at{" "}
						{[
							best.grindSize > 0 && `grind ${best.grindSize}`,
							formatExtractionTime(best.extractionTime),
						]
							.filter(Boolean)
							.join(", ")}
					</p>
				)}
				{next && (
					<p className="text-sm font-medium text-foreground">Next: {next}</p>
				)}
				{rethink && (
					<p className="text-sm font-medium text-foreground">
						You called it “{verdictOption(bean.status)?.label}”, but the last
						cup you rated was good.
					</p>
				)}
			</div>
		</li>
	);
}

/** Each coffee's cups in the order they were brewed, latest coffee first. */
export default function DialIns({ dialIns }: { dialIns: DialIn[] }) {
	const [all, setAll] = useState(false);
	const shown = all ? dialIns : dialIns.slice(0, FIRST);
	return (
		<div>
			<ul className="divide-y divide-line border-y border-line-strong">
				{shown.map((dialIn) => (
					<Row key={`${dialIn.bean.id}-${dialIn.method}`} dialIn={dialIn} />
				))}
			</ul>
			{dialIns.length > shown.length && (
				<button
					type="button"
					onClick={() => setAll(true)}
					className="group mt-2 min-h-11 text-[15px] text-ink-soft"
				>
					<span className="word-link">Show all {dialIns.length}</span>
				</button>
			)}
		</div>
	);
}
