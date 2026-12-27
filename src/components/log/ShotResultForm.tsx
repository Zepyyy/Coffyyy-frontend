import { Plus } from "lucide-react";
import { useState } from "react";
import { DEFAULT_FLOW } from "@/lib/defaults";
import { cn, formatExtractionTime } from "@/lib/utils";
import { chipClass, inputClass } from "./formStyles";
import NumberField from "./NumberField";
import {
	resultMissing,
	resultSeconds,
	type ShotResult,
	type ShotSession,
	shotFlow,
	yieldChoices,
} from "./shotSession";

/** What came out: the scale, the clock and a look at the pour. */
export default function ShotResultForm({
	session,
	result,
	onChange,
	onSave,
	onCancel,
	cancelLabel,
	busy,
	error,
}: {
	session: ShotSession;
	result: ShotResult;
	onChange: (result: ShotResult) => void;
	onSave: () => void;
	onCancel: () => void;
	cancelLabel: string;
	busy: boolean;
	error: string;
}) {
	const [notesOpen, setNotesOpen] = useState(result.notes !== "");
	const set = (changes: Partial<ShotResult>) =>
		onChange({ ...result, ...changes });
	const target = session.form.brewWeight;
	const missing = resultMissing(result);
	const flow = shotFlow(session);
	const time = formatExtractionTime(resultSeconds(result));

	return (
		<form
			className="method-espresso mx-auto w-full max-w-lg"
			onSubmit={(event) => {
				event.preventDefault();
				if (!missing && !busy) onSave();
			}}
		>
			<header className="min-w-0">
				<p className="truncate text-sm text-ink-soft">
					{session.bean} · grind {session.form.grindSize} ·{" "}
					{session.form.beanWeight} g in
				</p>
				<h1 className="font-display text-3xl italic tracking-tight">
					What came out
				</h1>
			</header>

			<div className="mt-5 space-y-6">
				<div>
					<div className="flex items-baseline justify-between gap-3">
						<p className="eyebrow">In the cup · g</p>
						<p id="yield-target" className="font-sans text-xs text-ink-soft">
							You aimed for {target} g
						</p>
					</div>
					<NumberField
						label="Weight in the cup in grams"
						unit="g"
						value={result.yield}
						onChange={(value) => set({ yield: value })}
						start={target}
						max={300}
						allowEmpty
						describedBy="yield-target"
						className="mt-1.5"
						inputClassName="h-20 text-5xl!"
					/>
					<div className="mt-1.5 grid grid-cols-5 gap-1.5">
						{yieldChoices(target).map((grams) => (
							<button
								key={grams}
								type="button"
								aria-label={`${grams} g in the cup`}
								aria-pressed={result.yield === grams}
								data-active={result.yield === grams}
								onClick={() => set({ yield: grams })}
								className={cn(
									chipClass(result.yield === grams),
									"px-0 text-sm",
								)}
							>
								{grams}
							</button>
						))}
					</div>
				</div>

				<label className="block">
					<span className="eyebrow block">Time · seconds</span>
					<input
						type="text"
						inputMode="decimal"
						autoComplete="off"
						aria-label="Shot time in seconds"
						placeholder="Not timed"
						value={result.seconds}
						onChange={(event) => set({ seconds: event.target.value })}
						onFocus={(event) => event.target.select()}
						onKeyDown={(event) => {
							if (event.key !== "Enter") return;
							// Done typing, not done with the shot.
							event.preventDefault();
							event.currentTarget.blur();
						}}
						enterKeyHint="done"
						className={cn(
							inputClass,
							"mt-1.5 h-12 w-36 py-0 font-data text-xl! font-semibold tabular-nums placeholder:font-sans placeholder:text-base placeholder:font-normal",
						)}
					/>
				</label>

				<div role="group" aria-labelledby="shot-flow">
					<p id="shot-flow" className="eyebrow">
						How did it flow?
					</p>
					<div className="mt-1.5 grid grid-cols-2 gap-1.5 min-[420px]:grid-cols-4">
						{DEFAULT_FLOW.map((option) => {
							const active = flow.value === option;
							return (
								<button
									key={option}
									type="button"
									aria-pressed={active}
									data-active={active}
									onClick={() => set({ flow: active ? "" : option })}
									className={cn(chipClass(active), "text-sm")}
								>
									{option}
								</button>
							);
						})}
					</div>
					{flow.fromTime && (
						<p className="mt-1.5 font-sans text-xs text-ink-soft">
							Picked from your {time}. Tap to change it.
						</p>
					)}
				</div>

				{notesOpen ? (
					<label className="block">
						<span className="eyebrow block">Notes</span>
						<textarea
							aria-label="Notes"
							value={result.notes}
							onChange={(event) => set({ notes: event.target.value })}
							className={cn(inputClass, "mt-1.5 min-h-20 w-full resize-y")}
						/>
					</label>
				) : (
					<button
						type="button"
						onClick={() => setNotesOpen(true)}
						className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-soft hover:text-foreground"
					>
						<Plus className="size-3.5" aria-hidden />
						Add notes
					</button>
				)}
			</div>

			<div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 mt-4 border-t border-line bg-paper py-2 sm:bottom-0">
				{error && (
					<p role="alert" className="pb-1.5 text-sm text-destructive">
						{error}
					</p>
				)}
				{missing && (
					<p id="shot-missing" className="pb-1.5 text-sm text-ink-soft">
						{missing}
					</p>
				)}
				<button
					type="submit"
					disabled={missing != null || busy}
					aria-describedby={missing ? "shot-missing" : undefined}
					className="key-frame key-frame-light h-14 w-full bg-ink font-display text-xl italic text-paper transition-colors hover:bg-ink/85 disabled:opacity-40"
				>
					{busy ? "Saving…" : "Save the shot"}
				</button>
			</div>
			<button
				type="button"
				onClick={onCancel}
				disabled={busy}
				className="min-h-11 text-sm text-ink-soft underline underline-offset-4 hover:text-foreground"
			>
				{cancelLabel}
			</button>
		</form>
	);
}
