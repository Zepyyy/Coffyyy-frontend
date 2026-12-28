import type { CSSProperties } from "react";
import { SHOT_TARGET } from "@/lib/espresso";
import { cn } from "@/lib/utils";
import { type ShotReading, type ShotSession, shotReading } from "./shotSession";
import { useElapsed } from "./useElapsed";
import { useKeepAwake } from "./useKeepAwake";

const SCALE_SECONDS = 45;
const at = (seconds: number) =>
	`${(Math.min(seconds, SCALE_SECONDS) / SCALE_SECONDS) * 100}%`;

const READING: Record<ShotReading, string> = {
	early: "Still early",
	ready: "Right on time",
	long: "Running long",
	forgotten: "Timer left running",
};

/** The shot is running: one clock, one weight to watch, one button. */
export default function ShotTimer({
	session,
	onStop,
	onCancel,
	cancelLabel,
	busy,
	error,
}: {
	session: ShotSession;
	onStop: () => void;
	onCancel: () => void;
	cancelLabel: string;
	busy: boolean;
	error: string;
}) {
	const elapsed = useElapsed(session.startedAt);
	const reading = shotReading(elapsed);
	const forgotten = reading === "forgotten";
	useKeepAwake(!forgotten);

	return (
		<section
			aria-label="Shot running"
			className="method-espresso mx-auto flex min-h-[calc(100svh-13rem)] w-full max-w-lg flex-col sm:min-h-0"
		>
			<header className="min-w-0">
				<p className="truncate text-sm text-ink-soft">
					Grind {session.form.grindSize} · {session.form.beanWeight} g ·{" "}
					{session.brewer}
				</p>
				<h1 className="truncate font-display text-2xl">{session.bean}</h1>
			</header>

			<div className="flex flex-1 flex-col justify-center py-5 text-center sm:py-10 [@media(max-height:610px)]:py-2">
				<p
					role="timer"
					aria-label="Shot time in seconds"
					className="font-data text-[clamp(5rem,min(42vw,24svh),11rem)] font-light leading-none tabular-nums"
				>
					{forgotten ? "–" : elapsed}
				</p>
				<div className="mt-5 [@media(max-height:610px)]:mt-3" aria-hidden>
					<div className="relative h-4 border-x border-line-strong">
						<div
							className="absolute inset-y-0 bg-band"
							style={{
								left: at(SHOT_TARGET.min),
								width: at(SHOT_TARGET.max - SHOT_TARGET.min),
							}}
						/>
						<span
							className={cn(
								"absolute",
								reading === "ready"
									? "mark bottom-0 size-4!"
									: "-top-1.5 -bottom-px w-px bg-foreground",
							)}
							style={{ left: at(elapsed) }}
						/>
					</div>
					<div
						className="stem"
						style={{ "--grown": at(elapsed) } as CSSProperties}
					/>
					<div className="relative mt-1.5 h-4 font-data text-xs text-ink-soft">
						{[SHOT_TARGET.min, SHOT_TARGET.max].map((seconds) => (
							<span
								key={seconds}
								className="absolute -translate-x-1/2"
								style={{ left: at(seconds) }}
							>
								{seconds}
							</span>
						))}
					</div>
				</div>
				<p
					role="status"
					className={cn(
						"mt-3 font-display text-2xl [@media(max-height:610px)]:mt-1",
						reading === "ready" ? "text-foreground" : "text-ink-soft",
					)}
				>
					{READING[reading]}
				</p>
				{!forgotten && (
					<p className="mt-1 font-sans text-base text-foreground">
						Stop at{" "}
						<strong className="font-data font-semibold">
							{session.form.brewWeight}
							<span className="ml-1">g</span>
						</strong>
					</p>
				)}
			</div>

			<button
				type="button"
				onClick={onStop}
				className="cloth-key h-28 w-full shrink-0 [@media(max-height:610px)]:h-20 touch-manipulation select-none text-4xl active:translate-y-px"
			>
				{forgotten ? "Enter the result" : "Stop"}
			</button>
			{error && (
				<p role="alert" className="mt-2 text-sm text-destructive">
					{error}
				</p>
			)}
			<button
				type="button"
				onClick={onCancel}
				disabled={busy}
				className="mt-1 min-h-11 self-start text-sm text-ink-soft underline underline-offset-4 hover:text-foreground"
			>
				{cancelLabel}
			</button>
		</section>
	);
}
