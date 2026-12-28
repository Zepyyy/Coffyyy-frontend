import { type CSSProperties, useEffect, useRef } from "react";
import type { BrewLogForm } from "./brewForm";
import { Button } from "@/components/ui/button";

import type { BrewSession } from "./brewSession";
import { shotElapsed } from "./shotSession";
import { useElapsed } from "./useElapsed";
import { useKeepAwake } from "./useKeepAwake";
import type { usePourChime } from "./usePourChime";
import ChimeButton from "./ChimeButton";
import { cn } from "@/lib/utils";
import { clockTime, pourProgress } from "@/lib/pourSchedule";

export default function V60Timer({
	chime,
	session,
	update,
	cancel,
	cancelLabel,
	save,
	busy,
	error,
}: {
	chime: ReturnType<typeof usePourChime>;
	session: BrewSession;
	update: (next: BrewSession) => void;
	cancel: () => void;
	cancelLabel: string;
	save: (actual: BrewLogForm & { machineId: number }) => void;
	busy: boolean;
	error: string;
}) {
	const actuals = session.actuals;
	const elapsed = useElapsed(session.startedAt, !actuals);
	const { current, next, nextIn, remaining, index, add } = pourProgress(
		session,
		elapsed,
	);
	const done = remaining === 0;
	const cue = done ? "done" : index;
	const previous = useRef(cue);
	useKeepAwake(!actuals && !done);
	useEffect(() => {
		if (previous.current === cue) return;
		previous.current = cue;
		if (!actuals && chime.enabled) chime.ring();
	}, [cue, chime, actuals]);
	const progress = 1 - remaining / session.duration;

	return (
		<section className="mx-auto w-full max-w-lg border border-line bg-paper-raised p-4 sm:p-7 [@media(max-height:610px)]:-mt-4 [@media(max-height:610px)]:p-2">
			<header className="mb-2 sm:mb-4 flex items-center justify-between gap-2">
				<div className="min-w-0">
					<p className="truncate text-sm text-ink-soft">
						{session.recipeName ?? "V60"} · {session.brewer}
					</p>
					<h1 className="truncate font-display text-2xl">
						{actuals ? "Finish brew" : session.bean}
					</h1>
				</div>
				{!actuals && <ChimeButton chime={chime} />}
			</header>
			{actuals ? (
				<form
					className="space-y-5"
					onSubmit={(e) => {
						e.preventDefault();
						save({
							...session.form,
							extractionTime: actuals.seconds,
							brewWeight: Number(actuals.water),
							targetRatio: undefined,
							waterTemp: actuals.temperature
								? Number(actuals.temperature)
								: undefined,
							notes: "",
						});
					}}
				>
					{(
						[
							{ key: "seconds", label: "Elapsed time · s", min: 0, step: 1 },
							{ key: "water", label: "Poured water · g", min: 0.1, step: 0.1 },
							{
								key: "temperature",
								label: "Water temperature · °C (optional)",
								min: 0,
								max: 100,
								step: 0.1,
							},
						] as const
					).map((field) => (
						<label key={field.key} className="grid gap-1 text-sm">
							{field.label}
							<input
								className="min-h-12 min-w-0 w-full border border-line-strong bg-paper px-3 font-data text-lg"
								type="number"
								min={field.min}
								max={"max" in field ? field.max : undefined}
								step={field.step}
								required={field.key !== "temperature"}
								value={actuals[field.key]}
								onChange={(e) =>
									update({
										...session,
										actuals: { ...actuals, [field.key]: e.target.value },
									})
								}
							/>
						</label>
					))}

					<Button variant="ink" className="h-12 w-full" disabled={busy}>
						Save brew
					</Button>
				</form>
			) : (
				<>
					<div className="on-cloth relative px-7 py-4 text-center sm:py-9 [@media(max-height:610px)]:py-2">
						<span className="cover-lines" aria-hidden />
						<p className="text-sm text-ink-soft">
							{done ? "Time’s up" : "Time remaining"}
						</p>
						<p
							className="font-data text-[clamp(3.75rem,17vw,5.75rem)] font-light leading-tight tabular-nums"
							role="timer"
							aria-label="Time remaining"
						>
							{clockTime(remaining)}
						</p>
						<div
							className="stem my-6 text-left"
							style={
								{
									"--grown": `${progress * 100}%`,
								} as CSSProperties
							}
							aria-hidden
						>
							{/* Every pour is a mark on the stem; the next one is coloured. */}
							{session.steps.map((step) => (
								<span
									key={step.atSeconds}
									className={cn(
										"mark absolute bottom-0 size-3!",
										(done || step !== next) && "bg-foreground/70!",
									)}
									style={{
										left: `${(step.atSeconds / session.duration) * 100}%`,
									}}
								/>
							))}
						</div>
						<div role="status" aria-atomic="true">
							{done ? (
								<>
									<p className="font-medium">All pours complete</p>
									<p className="my-1 font-display text-3xl">Enjoy your cup.</p>
								</>
							) : (
								<>
									<p className="text-base font-medium">
										Pour {index + 1} of {session.steps.length} · Add {add} g
									</p>
									<p className="my-1 font-display text-3xl sm:text-4xl">
										<strong className="font-semibold">{current.grams} g</strong>{" "}
										on scale
									</p>
								</>
							)}
						</div>
						<p className="mt-2 text-sm text-ink-soft">
							{done ? (
								`${clockTime(elapsed)} elapsed · ${session.form.brewWeight} g planned`
							) : next && nextIn != null ? (
								<>
									Next +{Number((next.grams - current.grams).toFixed(1))} g in{" "}
									<span className="font-data">{clockTime(nextIn)}</span>
								</>
							) : (
								"Let the last pour drain."
							)}
						</p>
					</div>
					<Button
						variant="ink"
						className="mt-3 h-12 w-full"
						onClick={() =>
							update({
								...session,
								actuals: {
									seconds: String(shotElapsed(session, Date.now())),
									water: String(session.form.brewWeight),
									temperature: "",
								},
							})
						}
					>
						Finish
					</Button>
				</>
			)}
			{error && <p role="alert">{error}</p>}
			<button
				className="mt-1 min-h-11 text-sm text-ink-soft underline underline-offset-4"
				disabled={busy}
				onClick={cancel}
			>
				{cancelLabel}
			</button>
		</section>
	);
}
