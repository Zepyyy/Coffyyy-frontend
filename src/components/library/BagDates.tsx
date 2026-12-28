import { useState } from "react";
import { inputClass } from "@/components/log/formStyles";
import { Button } from "@/components/ui/button";
import { type BagChange, dayKey, daysOffRoast, latestBag } from "@/lib/bags";
import { changeBeanBags } from "@/lib/data";
import { cn, relativeDayInText } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";

/** "roasted today", "14 days off roast" */
function age(days: number) {
	if (days === 0) return "Roasted today";
	return `${days} day${days === 1 ? "" : "s"} off roast`;
}

/**
 * The bag being drunk: when it was roasted, and whether it is empty. Buying
 * the same bean again starts a new bag here, so its brews stay together.
 */
export default function BagDates({ bean }: { bean: Beans }) {
	const [failed, setFailed] = useState(false);
	const bag = latestBag(bean);
	const bags = bean.bags?.length ?? 0;
	const days = daysOffRoast(bag, new Date());

	async function change(next: BagChange) {
		setFailed(false);
		try {
			if ((await changeBeanBags(next, bean.id)) !== 1)
				throw new Error("Bean no longer exists");
		} catch {
			setFailed(true);
		}
	}

	return (
		<div>
			<p className="eyebrow">
				{bean.finished
					? bag?.emptiedAt
						? `Bag empty since ${relativeDayInText(bag.emptiedAt)}`
						: "Bag empty"
					: bags > 1
						? `Bag ${bags}`
						: "This bag"}
			</p>
			{bean.finished ? (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
					<Button
						type="button"
						variant="outline"
						className="min-h-11"
						onClick={() => change({ type: "new" })}
					>
						I bought it again
					</Button>
					<button
						type="button"
						className="group min-h-11 text-[15px] text-ink-soft"
						onClick={() => change({ type: "not-empty" })}
					>
						<span className="word-link">Not empty yet</span>
					</button>
				</div>
			) : (
				<div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1">
					<label className="flex items-center gap-2 text-[15px] text-ink-soft">
						Roasted
						<input
							// Another bag starts with its own date.
							key={bag?.startedAt}
							type="date"
							max={dayKey(new Date())}
							defaultValue={bag?.roastedOn ?? ""}
							// Saved on leaving: a date half typed is already a valid one.
							onBlur={(event) => {
								const { value, validity } = event.target;
								if (validity.valid && value !== (bag?.roastedOn ?? ""))
									void change({ type: "roasted", on: value });
							}}
							className={cn(inputClass, "min-h-11")}
						/>
					</label>
					{days != null && (
						<span className="font-data text-[15px] text-foreground">
							{age(days)}
						</span>
					)}
					<button
						type="button"
						className="group min-h-11 text-[15px] text-ink-soft"
						onClick={() => change({ type: "empty" })}
					>
						<span className="word-link">Bag empty</span>
					</button>
				</div>
			)}
			{failed && (
				<p role="alert" className="text-xs text-destructive">
					Couldn’t save the bag. Try again.
				</p>
			)}
		</div>
	);
}
