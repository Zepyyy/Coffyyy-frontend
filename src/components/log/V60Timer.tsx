import { useEffect, useRef, useState } from "react";
import type { BrewLogForm } from "./brewForm";
import { Button } from "@/components/ui/button";

import type { BrewSession } from "./brewSession";
import type { usePourChime } from "./usePourChime";
import ChimeButton from "./ChimeButton";
import { clockTime, pourGuide, pourProgress } from "@/lib/pourSchedule";
function useKeepAwake(active: boolean) {
	useEffect(() => {
		if (!active || !navigator.wakeLock) return;
		let disposed = false;
		let lock: WakeLockSentinel | undefined;
		async function acquire() {
			if (document.hidden || (lock && !lock.released)) return;
			try {
				const next = await navigator.wakeLock.request("screen");
				if (disposed || document.hidden) void next.release();
				else lock = next;
			} catch {
				/* Battery saver and browser policies can decline. */
			}
		}
		void acquire();
		document.addEventListener("visibilitychange", acquire);
		return () => {
			disposed = true;
			document.removeEventListener("visibilitychange", acquire);
			void lock?.release();
		};
	}, [active]);
}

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
	const elapsedNow = () =>
		Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000));
	const [elapsed, setElapsed] = useState(elapsedNow);
	useEffect(() => {
		if (session.actuals) return;
		const tick = () =>
			setElapsed(
				Math.max(0, Math.floor((Date.now() - session.startedAt) / 1000)),
			);
		tick();
		const timer = window.setInterval(tick, 250);
		document.addEventListener("visibilitychange", tick);
		return () => {
			clearInterval(timer);
			document.removeEventListener("visibilitychange", tick);
		};
	}, [session.startedAt, session.actuals]);
	const actuals = session.actuals;
	// Also resume sessions started before countdown guides shipped.
	const guide = session.steps.length
		? {
				steps: session.steps,
				duration:
					session.duration ??
					Math.max(180, session.steps[session.steps.length - 1].atSeconds + 60),
			}
		: pourGuide(session.form.brewWeight);
	const { current, next, nextIn, remaining, index, add } = pourProgress(
		guide,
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
	return (
		<section className="mx-auto w-full max-w-lg border border-line bg-paper-raised p-4 sm:p-7 [@media(max-height:610px)]:-mt-4 [@media(max-height:610px)]:p-2">
			<header className="mb-2 sm:mb-4 flex items-center justify-between gap-2">
				<div className="min-w-0">
					<p className="truncate text-sm text-ink-soft">
						{session.recipeName ?? "V60"} · {session.brewer}
					</p>
					<h1 className="truncate font-display text-2xl italic">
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
					<div className="relative overflow-hidden bg-[#08272c] px-3 py-4 [@media(max-height:610px)]:py-2 text-center text-[#fffaf0] sm:py-7">
						<p className="text-sm text-[#d3e2dd]">
							{done ? "Time’s up" : "Time remaining"}
						</p>
						<p
							className="font-data text-[clamp(3.75rem,17vw,5.75rem)] font-medium leading-tight tracking-tighter tabular-nums"
							role="timer"
							aria-label="Time remaining"
						>
							{clockTime(remaining)}
						</p>
						<div className="relative mx-3 my-4 h-1 bg-white/25" aria-hidden>
							<div
								className="h-full origin-left bg-[#f7b478] motion-safe:transition-transform motion-safe:duration-500"
								style={{
									transform: `scaleX(${1 - remaining / guide.duration})`,
								}}
							/>
							{guide.steps.map((step) => (
								<span
									key={step.atSeconds}
									className="absolute -top-1 h-3 w-0.5 bg-[#fffaf0]"
									style={{
										left: `${(step.atSeconds / guide.duration) * 100}%`,
									}}
								/>
							))}
						</div>
						<div role="status" aria-atomic="true">
							{done ? (
								<>
									<p className="text-[#ffca93]">All pours complete</p>
									<p className="my-1 font-display text-3xl italic">
										Enjoy your cup.
									</p>
								</>
							) : (
								<>
									<p className="text-base text-[#ffca93]">
										Pour {index + 1} of {guide.steps.length} · Add {add} g
									</p>
									<p className="my-1 font-display text-3xl italic sm:text-4xl">
										<strong className="font-semibold">{current.grams} g</strong>{" "}
										on scale
									</p>
								</>
							)}
						</div>
						<p className="mt-2 text-sm text-[#d3e2dd]">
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
									seconds: String(elapsedNow()),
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
