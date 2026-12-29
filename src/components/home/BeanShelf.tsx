import { Fragment, useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import BeanSwatch from "@/components/crest/BeanSwatch";
import AddCard from "@/components/library/AddCard";
import { useShelfInsights } from "@/hooks/api/useBeanPicks";
import { useBrewCountForBeanId } from "@/hooks/api/useStats";
import type { BeanPick, BeanPicks } from "@/lib/beanPicks";
import { isBrewMethod } from "@/lib/brewMethods";
import type { Beans } from "@/types/BeanTypes";
import type { BrewMethod } from "@/types/BrewTypes";
import BeanSelectorCard from "./BeanSelectorCard";
import BestBrewPanel from "./BestBrewPanel";
import NoBrewsPanel from "./NoBrewsPanel";

/**
 * Keeps the tapped bean and its notes on screen together: when little of the
 * notes shows, the bean moves to the top. `shownId` is the bean they are about.
 */
function useKeepTogether(shownId: number | undefined) {
	const shelf = useRef<HTMLDivElement>(null);
	const wanted = useRef<number | null>(null);
	useEffect(() => {
		if (wanted.current == null || wanted.current !== shownId) return;
		wanted.current = null;
		const notes = shelf.current?.querySelector("[data-notes]");
		if (!notes || notes.getBoundingClientRect().top < innerHeight * 0.55)
			return;
		const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
		notes.previousElementSibling?.scrollIntoView({
			block: "start",
			behavior: reduced ? "instant" : "smooth",
		});
	});
	return {
		shelf,
		bringUp: (id: number | null) => {
			wanted.current = id;
		},
	};
}

/** One tap from the brew, with the grind large enough to read from the counter. */
function BrewLink({ pick, method }: { pick: BeanPick; method: BrewMethod }) {
	const { bean, glance } = pick;
	return (
		<Link
			to={`/log/brew?bean=${bean.id}&method=${method}`}
			className="group flex min-h-14 items-center justify-between gap-2 border-t border-line px-3 transition-colors hover:bg-paper sm:px-4"
		>
			{glance.grind != null ? (
				<span className="flex items-baseline gap-2">
					<span className="eyebrow">Grind</span>
					<span className="method-ink font-data text-3xl font-light leading-none tabular-nums">
						{glance.grind}
					</span>
				</span>
			) : (
				<span className="eyebrow">No grind yet</span>
			)}
			<span className="text-[15px] font-medium">
				<span className="word-link">Brew</span>
				<span className="sr-only"> {bean.name}</span>
			</span>
		</Link>
	);
}

/**
 * The bags you can brew from, best first. A bean's notes open right under it.
 * Everything else about beans lives in the Library.
 */
export default function BeanShelf({
	picks: { open, aside, shelf: beans, method },
}: {
	picks: BeanPicks;
}) {
	const [searchParams, setSearchParams] = useSearchParams();
	const selectedId = Number(searchParams.get("bean")) || undefined;
	const selected = beans.find((bean) => bean.id === selectedId);

	// Unset = the method you brew with, or the bean's latest if it has none.
	const methodParam = searchParams.get("method");
	const answer = useShelfInsights(
		selectedId,
		isBrewMethod(methodParam) ? methodParam : method,
	);
	const settled = answer != null && answer.beanId === selectedId;
	const brewCount = useBrewCountForBeanId(selectedId);
	const { shelf, bringUp } = useKeepTogether(
		settled ? selected?.id : undefined,
	);

	function selectBean(id: number) {
		const closing = id === selectedId;
		bringUp(closing ? null : id);
		setSearchParams(
			(prev) => {
				prev.delete("method");
				if (closing) prev.delete("bean");
				else prev.set("bean", String(id));
				return prev;
			},
			{ replace: true },
		);
	}

	function selectMethod(next: BrewMethod) {
		setSearchParams(
			(prev) => {
				prev.set("method", next);
				return prev;
			},
			{ replace: true },
		);
	}

	const notes = (bean: Beans) => (
		<div data-notes className="col-span-full">
			{answer?.insights && (
				<BestBrewPanel
					insights={answer.insights}
					brewCount={brewCount}
					bean={bean}
					onMethodChange={selectMethod}
				/>
			)}
			{settled && !answer.insights && (
				<NoBrewsPanel bean={bean} method={method} />
			)}
		</div>
	);
	const onCard = open.some(({ bean }) => bean.id === selectedId);

	return (
		<section className={`rise w-full space-y-4 method-${method}`}>
			<div
				className="flex flex-wrap items-baseline justify-between gap-x-6"
				data-grain-anchor="shelf-heading"
				data-grain-quiet
			>
				<h2 className="font-display text-3xl text-foreground">What to brew</h2>
				<div className="flex gap-x-6 text-[15px] font-medium text-ink-soft">
					<Link
						to="/log/bean"
						className="group inline-flex min-h-11 items-center transition-colors hover:text-foreground"
					>
						<span className="word-link">Add a bean</span>
					</Link>
					<Link
						to="/library#beans"
						className="group inline-flex min-h-11 items-center transition-colors hover:text-foreground"
					>
						<span className="word-link">
							{beans.length === 1 ? "Library" : `All ${beans.length} beans`}
						</span>
					</Link>
				</div>
			</div>

			{/* Dense, so the cards after an open bean still fill its row. */}
			<div
				ref={shelf}
				data-grain-anchor="shelf"
				className="grid grid-flow-row-dense grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4"
			>
				{open.map((pick) => (
					<Fragment key={pick.bean.id}>
						<BeanSelectorCard
							bean={pick.bean}
							selected={pick.bean.id === selectedId}
							record={pick.record}
							onClick={() => selectBean(pick.bean.id)}
						>
							<BrewLink pick={pick} method={method} />
						</BeanSelectorCard>
						{pick.bean.id === selectedId && notes(pick.bean)}
					</Fragment>
				))}
				{open.length === 0 && (
					<AddCard label="Open a new bag" to="/log/bean" className="min-h-40" />
				)}
				{aside.length > 0 && (
					<div
						className="col-span-full flex scroll-mt-[calc(5rem+env(safe-area-inset-top))] flex-wrap items-center gap-x-5 text-[15px]"
						data-grain-quiet
					>
						<span className="text-ink-faint">Less keen on</span>
						{aside.map(({ bean }) => (
							<button
								key={bean.id}
								type="button"
								aria-pressed={bean.id === selectedId}
								onClick={() => selectBean(bean.id)}
								className="group inline-flex min-h-11 items-center gap-2 text-ink-soft transition-colors hover:text-foreground aria-pressed:text-foreground"
							>
								<BeanSwatch beanId={bean.id} className="h-2.5 w-4" />
								<span className="word-link plain">{bean.name}</span>
							</button>
						))}
					</div>
				)}
				{selected && !onCard && notes(selected)}
			</div>
		</section>
	);
}
