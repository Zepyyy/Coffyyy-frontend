import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import SteamCup from "@/components/ui/SteamCup";

/** Home's opening words over one of the original look's drawn scenes. */
export default function JournalGreeting({
	today,
	greeting,
	status,
	action,
	other,
}: {
	today: string;
	greeting: string;
	status: string;
	action: { to: string; label: string };
	other: { to: string; label: string };
}) {
	return (
		<section className="rise flex flex-col gap-5 pt-2 sm:gap-8 sm:pt-0 xl:flex-row xl:items-end xl:justify-between">
			<div className="min-w-0">
				<p className="eyebrow" data-grain-quiet>
					{today}
				</p>
				<h1
					data-grain-quiet
					className="mt-1 text-balance font-display text-[clamp(3.05rem,14vw,3.95rem)] leading-[1.02] text-foreground sm:text-[3.65rem] lg:text-[4.55rem]"
				>
					{greeting}
				</h1>
				<p className="mt-3 text-sm text-ink-soft" data-grain-quiet>
					{status}
				</p>
				<Link
					className="mt-1 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"
					to={other.to}
					data-grain-quiet
				>
					{other.label} <ArrowRight className="size-4" aria-hidden />
				</Link>
			</div>
			<Link
				to={action.to}
				className="key-line grain-glass group flex w-full shrink-0 items-center gap-4 border border-line-strong px-5 py-4 active:translate-y-px sm:px-7 xl:w-[22rem]"
			>
				<SteamCup className="size-12 shrink-0 text-dye" />
				<span className="font-display text-[2.1rem] leading-none">
					{action.label}
				</span>
				<ArrowRight
					className="ml-auto size-5 text-ink-faint transition-all duration-300 ease-soft group-hover:translate-x-1 group-hover:text-ink"
					aria-hidden
				/>
			</Link>
		</section>
	);
}
