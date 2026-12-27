import { useState } from "react";
import { MethodStamp } from "@/components/method/MethodMarks";
import { SHOT_TARGET } from "@/lib/espresso";
import { cn } from "@/lib/utils";
import NumberField from "./NumberField";

/**
 * What to do at the grinder: one instruction, why, and the numbers to set.
 * Everything measured later waits for the shot.
 */
export default function ShotPlan({
	headline,
	reason,
	grind,
	suggestedGrind,
	dose,
	doseRange,
	target,
	onGrind,
	onDose,
	onReset,
	resetLabel,
}: {
	headline: string;
	reason: string;
	grind: number;
	/** The grind the headline speaks of. */
	suggestedGrind: number;
	dose: number;
	doseRange: { min: number; max: number };
	/** Yield to stop at (g). */
	target: number;
	onGrind: (grind: number) => void;
	onDose: (dose: number) => void;
	onReset?: () => void;
	resetLabel?: string;
}) {
	const [doseOpen, setDoseOpen] = useState(false);
	const fact = "min-w-0 px-3 py-3 text-left";
	const figure =
		"mt-1 block font-data text-2xl font-semibold tabular-nums text-foreground";

	return (
		<section
			aria-label="Your next shot"
			className="method-espresso relative border border-line bg-paper-raised shadow-card"
		>
			<MethodStamp
				method="espresso"
				size="sm"
				tilt
				className="absolute -top-2 right-3"
			/>
			<div className="px-4 pt-4 pb-4 pr-16 sm:px-6 sm:pt-5">
				<h2 className="text-balance font-display text-[1.75rem] italic leading-tight tracking-tight text-foreground sm:text-3xl">
					{headline}
				</h2>
				<p className="mt-1.5 max-w-prose font-sans text-sm text-ink-soft">
					{reason}
				</p>
				{onReset && (
					<button
						type="button"
						onClick={onReset}
						className="mt-1 min-h-11 font-sans text-sm text-ink-soft underline underline-offset-4 hover:text-foreground"
					>
						{resetLabel}
					</button>
				)}
			</div>
			<div className="border-t border-line px-4 py-4 sm:px-6">
				<div className="flex min-h-6 items-baseline justify-between gap-3">
					<p className="eyebrow">Grind</p>
					{grind !== suggestedGrind && (
						<button
							type="button"
							onClick={() => onGrind(suggestedGrind)}
							className="-my-3 min-h-11 font-sans text-sm text-ink-soft underline underline-offset-4 hover:text-foreground"
						>
							Back to {suggestedGrind}
						</button>
					)}
				</div>
				<NumberField
					label="Grind"
					value={grind}
					onChange={(value) => value != null && onGrind(value)}
					className="mt-1.5"
					inputClassName="method-ink h-20 text-5xl!"
				/>
				<p className="mt-1.5 flex justify-between font-data text-[10px] uppercase tracking-[0.12em] text-ink-faint">
					<span>Finer, slower</span>
					<span>Coarser, faster</span>
				</p>
			</div>
			<div className="grid grid-cols-3 divide-x divide-line border-t border-line">
				<button
					type="button"
					aria-expanded={doseOpen}
					aria-controls="shot-dose"
					aria-label={`Dose in, ${dose} g. Change`}
					onClick={() => setDoseOpen(!doseOpen)}
					className={cn(
						fact,
						"transition-colors hover:bg-paper-sunken/60 sm:pl-6",
					)}
				>
					<span className="eyebrow block">Dose in</span>
					<span
						className={cn(
							figure,
							"underline decoration-line-strong decoration-1 underline-offset-[6px]",
						)}
					>
						{dose}
						<span className="ml-0.5 text-sm font-normal text-ink-soft">g</span>
					</span>
				</button>
				<div className={fact}>
					<span className="eyebrow block">Stop at</span>
					<span className={figure}>
						{target}
						<span className="ml-0.5 text-sm font-normal text-ink-soft">g</span>
					</span>
				</div>
				<div className={fact}>
					<span className="eyebrow block">In about</span>
					<span className={cn(figure, "whitespace-nowrap")}>
						{SHOT_TARGET.min}–{SHOT_TARGET.max}
						<span className="ml-0.5 text-sm font-normal text-ink-soft">s</span>
					</span>
				</div>
			</div>
			{doseOpen && (
				<div id="shot-dose" className="border-t border-line px-4 py-4 sm:px-6">
					<NumberField
						label="Dose in grams"
						unit="g"
						value={dose}
						step={0.5}
						min={doseRange.min}
						max={doseRange.max}
						onChange={(value) => value != null && onDose(value)}
						inputClassName="text-2xl!"
					/>
				</div>
			)}
		</section>
	);
}
