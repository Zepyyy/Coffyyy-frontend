import { Star } from "lucide-react";
import { useState } from "react";
import BeanVerdictPicker from "@/components/feedback/BeanVerdictPicker";
import {
	nearestOption,
	RATING_ENDS,
	RATING_WORDS,
	STRENGTH_OPTIONS,
	TASTE_OPTIONS,
	tasteDirection,
	type TastingOption,
} from "@/components/feedback/tastingScale";
import TasteStrengthChart from "@/components/home/TasteStrengthChart";
import { Button } from "@/components/ui/button";
import { methodConfig } from "@/lib/brewMethods";
import { updateHeldBrew } from "@/lib/data";
import { cn } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";

type Answer = {
	/** The stored score, or the tapped word's; null = unknown. */
	value: number | null;
	/** Only a tap makes an answer worth writing back. */
	touched: boolean;
};

/** One question about the cup, answered with a word. Tapping it again clears. */
function WordScale({
	label,
	options,
	answer,
	onChange,
	className,
}: {
	label: string;
	options: readonly TastingOption[];
	answer: Answer;
	onChange: (answer: Answer) => void;
	className?: string;
}) {
	const selected = nearestOption(options, answer.value);
	return (
		<div
			role="group"
			aria-label={label}
			className={cn("grid gap-0.5 min-[380px]:gap-1", className)}
		>
			{options.map((option) => {
				const active = option === selected;
				return (
					<button
						key={option.label}
						type="button"
						onClick={() =>
							onChange({ value: active ? null : option.value, touched: true })
						}
						aria-pressed={active}
						data-active={active}
						className={cn(
							"opt-frame flex min-h-12 min-w-0 items-center justify-center border px-0.5 text-center font-sans text-xs leading-tight transition-colors [overflow-wrap:normal] min-[380px]:text-[13px]",
							active
								? "border-primary bg-primary/10 text-primary-800 dark:text-primary-200"
								: "border-line-strong bg-paper-raised text-ink-soft hover:border-primary/40 hover:text-foreground",
						)}
					>
						{option.label}
					</button>
				);
			})}
		</div>
	);
}

/**
 * Post-taste feedback for one brew, asked in the order you notice things: how
 * it tasted, how strong it was, then the stars, and the bean verdict (saved on
 * the bean). Unanswered questions are left out, so a quick save never invents
 * "balanced" data and an old in-between score survives until it is changed.
 */
export default function BrewFeedback({
	brew,
	bean,
	onSaved,
	onSavingChange,
	onDismiss,
	bare = false,
}: {
	brew: Brews;
	bean?: { id: number; name?: string; status?: Beans["status"] } | null;
	onSaved?: () => void;
	onSavingChange?: (saving: boolean) => void;
	onDismiss?: () => void;
	/** Skip the card chrome when embedding in another surface. */
	bare?: boolean;
}) {
	const [overallRating, setOverallRating] = useState(brew.overallRating ?? 0);
	const [taste, setTaste] = useState<Answer>({
		value: brew.tasteScore ?? null,
		touched: false,
	});
	const [strength, setStrength] = useState<Answer>({
		value: brew.strengthScore ?? null,
		touched: false,
	});
	const [saving, setSaving] = useState(false);
	const [saved, setSaved] = useState(false);
	const [saveError, setSaveError] = useState<string | null>(null);
	const hasFeedback =
		overallRating > 0 ||
		taste.value != null ||
		strength.value != null ||
		brew.overallRating != null ||
		brew.tasteScore != null ||
		brew.strengthScore != null;

	const date = new Date(brew.date).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

	const specs = [
		brew.grindSize != null ? `grind ${brew.grindSize}` : null,
		[
			brew.beanWeight ? `${brew.beanWeight}g` : null,
			brew.brewWeight ? `${brew.brewWeight}g` : null,
		]
			.filter(Boolean)
			.join(" → "),
	]
		.filter(Boolean)
		.join(" · ");

	async function handleSave() {
		if (saving || !hasFeedback) return;
		setSaveError(null);
		setSaving(true);
		onSavingChange?.(true);
		try {
			const payload: Partial<Brews> = {};
			if (overallRating > 0) payload.overallRating = overallRating;
			else if (brew.overallRating != null) payload.overallRating = undefined;
			if (taste.touched) payload.tasteScore = taste.value ?? undefined;
			if (strength.touched) payload.strengthScore = strength.value ?? undefined;
			if ((await updateHeldBrew(payload, brew)) !== 1) {
				throw new Error("Brew no longer exists");
			}
		} catch {
			setSaveError(
				"Couldn’t save your notes. Your changes are still here; try again.",
			);
			return;
		} finally {
			setSaving(false);
			onSavingChange?.(false);
		}
		setSaved(true);
		onSaved?.();
	}

	const body = (
		<div className="space-y-5">
			<div className="flex items-start justify-between gap-4">
				<div className="min-w-0">
					<p className="eyebrow" role={saved ? "status" : undefined}>
						{saved ? "Notes saved" : "How was that cup?"}
					</p>
					{bean?.name && (
						<p className="mt-1 truncate font-display text-xl italic tracking-tight text-foreground">
							<span data-tasting-anchor="name">{bean.name}</span>
						</p>
					)}
					<p className="eyebrow mt-1.5">
						<span data-tasting-anchor="date">{date}</span>
						{specs ? ` · ${specs}` : ""}
					</p>
				</div>
				{onDismiss && !saved && (
					<button
						type="button"
						onClick={onDismiss}
						disabled={saving}
						className="min-h-11 px-2 font-data text-[11px] uppercase tracking-[0.08em] text-ink-faint transition-colors hover:text-foreground shrink-0"
					>
						Later
					</button>
				)}
			</div>

			{!saved && (
				<fieldset disabled={saving} className="min-w-0 space-y-5">
					{/* Two questions, and the compass drawing the answer beside them. */}
					<div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 gap-y-4 sm:grid-cols-[minmax(0,1fr)_12rem] sm:items-start sm:gap-x-8">
						<div className="space-y-2 max-sm:col-span-2">
							<p className="eyebrow">Taste</p>
							<WordScale
								label="Taste"
								options={TASTE_OPTIONS}
								answer={taste}
								onChange={setTaste}
								className="grid-cols-[1fr_1fr_1.4fr_1fr_1fr]"
							/>
							<p className="font-sans text-xs leading-snug text-ink-soft">
								Sour is sharp like lemon, on the sides of the tongue. Bitter is
								dry and burnt, and stays at the back.
							</p>
							{/* The line is held open so answering never moves the next row. */}
							{methodConfig(brew.method).method !== "espresso" && (
								<p
									aria-live="polite"
									className="min-h-5 font-sans text-[13px] text-foreground"
								>
									{tasteDirection(taste.value, brew.method)}
								</p>
							)}
						</div>
						<TasteStrengthChart
							ChartData={[]}
							current={{ taste: taste.value, strength: strength.value }}
							className="block w-36 max-sm:order-1 max-sm:-mx-6 max-sm:-my-4 max-sm:[&_path]:[vector-effect:non-scaling-stroke] max-sm:[&_text]:hidden sm:row-span-2 sm:w-full sm:self-center"
						/>
						<div className="space-y-2">
							<p className="eyebrow">Strength</p>
							<WordScale
								label="Strength"
								options={STRENGTH_OPTIONS}
								answer={strength}
								onChange={setStrength}
								className="grid-cols-3"
							/>
						</div>
					</div>

					<div className="border-t border-line/70 pt-4">
						<p className="eyebrow">Overall rating</p>
						<div
							className="flex flex-wrap items-center"
							role="group"
							aria-label="Overall rating"
						>
							{Array.from({ length: 5 }, (_, index) => {
								const value = index + 1;
								const active = value <= overallRating;
								return (
									<button
										key={value}
										type="button"
										onClick={() => setOverallRating(value)}
										aria-pressed={overallRating === value}
										className="-ml-1 flex size-11 shrink-0 items-center justify-center first:ml-[-0.7rem]"
										aria-label={`Rate ${value} out of 5`}
									>
										<Star
											className={cn(
												"size-5 transition-colors",
												active
													? "fill-crema text-crema"
													: "text-line-strong hover:text-crema",
											)}
										/>
									</button>
								);
							})}
						</div>
						<div className="flex min-h-11 items-center gap-2">
							<p
								aria-live="polite"
								className={cn(
									"font-sans text-[13px]",
									overallRating > 0 ? "text-foreground" : "text-ink-faint",
								)}
							>
								{overallRating > 0
									? RATING_WORDS[overallRating - 1]
									: RATING_ENDS}
							</p>
							{overallRating > 0 && (
								<button
									type="button"
									onClick={() => setOverallRating(0)}
									className="min-h-11 px-2 font-data text-[10px] uppercase tracking-[0.14em] text-ink-faint hover:text-foreground"
								>
									Clear
								</button>
							)}
						</div>
					</div>

					{bean && (
						<div className="border-t border-line/70 pt-4">
							<BeanVerdictPicker beanId={bean.id} status={bean.status} />
						</div>
					)}

					{saveError && (
						<p role="alert" className="font-sans text-sm text-destructive">
							{saveError}
						</p>
					)}
					<div className="flex justify-end">
						<Button
							type="button"
							variant="ink"
							onClick={handleSave}
							disabled={saving || !hasFeedback}
							className="w-full sm:w-auto sm:min-w-48"
						>
							{saving ? "Saving…" : "Save notes"}
						</Button>
					</div>
				</fieldset>
			)}
		</div>
	);

	if (bare) return body;

	return <div className="border border-line bg-paper-raised p-5">{body}</div>;
}
