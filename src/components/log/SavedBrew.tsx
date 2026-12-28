import { useState } from "react";
import { Link, useNavigate } from "react-router";
import BrewFeedback from "@/components/feedback/BrewFeedback";
import { Button } from "@/components/ui/button";
import SteamCup from "@/components/ui/SteamCup";
import type { ShotAdvice } from "@/lib/espresso";
import type { BeanCardProps } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";

/** A next step after saving: a silver-ruled row, what it is for on the right. */
function NextStepRow({
	label,
	hint,
	onClick,
}: {
	label: string;
	hint: string;
	onClick: () => void;
}) {
	return (
		<button
			type="button"
			onClick={onClick}
			className="group relative flex w-full items-center justify-between gap-3 border-t border-line py-3.5 text-left"
		>
			<span className="font-display text-lg text-ink-soft transition-colors group-hover:text-foreground">
				{label}
			</span>
			<span className="flex items-center gap-2 font-data text-sm text-ink-faint transition-colors group-hover:text-foreground">
				{hint}
			</span>
			<span
				aria-hidden
				className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-dye transition-transform duration-300 ease-soft group-hover:scale-x-100"
			/>
		</button>
	);
}

/**
 * The brew is in the book. An espresso is being drunk right now, so its taste
 * questions are open and the next shot's setting follows them live; other cups
 * still need to cool.
 */
export default function SavedBrew({
	brew,
	bean,
	advice,
	onAnother,
}: {
	brew: Brews;
	bean: BeanCardProps | undefined;
	advice?: ShotAdvice | null;
	onAnother: () => void;
}) {
	const navigate = useNavigate();
	const espresso = brew.method === "espresso";
	const [feedbackOpen, setFeedbackOpen] = useState(espresso);
	const [feedbackSaved, setFeedbackSaved] = useState(false);
	const noun = espresso ? "shot" : "brew";

	return (
		<div className="mx-auto w-full max-w-3xl">
			<div className="rise space-y-5 rounded-xl border border-line bg-paper-raised p-4 shadow-card sm:p-8">
				<div className="flex items-start justify-between gap-4">
					<div className="min-w-0">
						<p className="eyebrow">{espresso ? "Shot" : "Brew"} logged</p>
						<h1 className="mt-1 break-words font-display text-4xl text-foreground">
							{bean?.name ?? "Brew"} in the book.
						</h1>
					</div>
					{/* The cup is still fresh, and steams while you taste it. */}
					<SteamCup className="size-14 shrink-0 text-dye-deep" />
				</div>

				{advice && (
					<div role="status" className="border-l border-dye pl-3">
						<p className="eyebrow">Next time</p>
						<p className="mt-0.5 font-display text-2xl text-foreground">
							{advice.headline}
						</p>
						<p className="mt-0.5 font-sans text-sm text-ink-soft">
							{advice.reason}
						</p>
					</div>
				)}

				{feedbackOpen && (
					<div className="border-t border-line pt-5">
						<BrewFeedback
							brew={brew}
							bean={bean ? { id: bean.id, status: bean.status } : null}
							onSaved={() => setFeedbackSaved(true)}
							onDismiss={() => setFeedbackOpen(false)}
						/>
					</div>
				)}

				<div className="space-y-5 pt-1">
					<Button
						variant={feedbackOpen && !feedbackSaved ? "outline" : "ink"}
						onClick={() => navigate("/home")}
						className="group h-12 w-full gap-3 sm:w-auto sm:min-w-56"
					>
						Done
					</Button>

					<div className="border-b border-line">
						{!feedbackOpen && (
							<NextStepRow
								label={feedbackSaved ? "Edit taste notes" : "Add taste notes"}
								hint={feedbackSaved ? "saved" : "after tasting"}
								onClick={() => setFeedbackOpen(true)}
							/>
						)}
						{brew.method === "pour-over" && !brew.recipeId && (
							<Link
								className="flex min-h-12 items-center justify-between border-t border-line text-sm"
								to={`/recipes/new?fromBrew=${brew.id}`}
							>
								Save as recipe
							</Link>
						)}
						<NextStepRow
							label={`Log another ${noun}`}
							hint="same bean"
							onClick={onAnother}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
