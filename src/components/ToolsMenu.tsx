import { Check, Settings2 } from "lucide-react";
import { Popover } from "radix-ui";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { BACKGROUNDS, isPanorama } from "@/components/grain/creatures";
import {
	useActiveBackground,
	useMotionToggle,
} from "@/components/grain/useActiveBackground";
import {
	printFor,
	setGrainPrefs,
	setPrint,
} from "@/components/grain/useGrainPrefs";
import Ornament from "@/components/ornament/Ornament";
import canopy from "@/assets/scenes/canopy-swatch.webp";
import { useTheme } from "@/contexts/ThemeContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import { type LookId, LOOKS } from "@/looks/looks";

const row =
	"flex w-full items-center justify-between min-h-11 sm:min-h-0 px-3 py-2.5 text-left font-data text-xs text-ink-soft transition-colors hover:bg-paper-sunken hover:text-foreground sm:py-2";

/** A corner of the look itself: its cloth, with its ornament drawn on it. */
function Swatch({ look, chosen }: { look: LookId; chosen: boolean }) {
	return (
		<span
			data-look={look}
			aria-hidden
			className={cn(
				"on-cloth relative h-9 w-13 shrink-0 overflow-hidden outline outline-offset-2 transition-colors",
				chosen ? "outline-dye-deep" : "outline-transparent",
			)}
		>
			{look === "original" ? (
				<img src={canopy} alt="" className="size-full object-cover" />
			) : (
				<Ornament look={look} piece="posy" ground="cloth" replay />
			)}
		</span>
	);
}

/** Settings: the theme, what belongs to it, then the workshop pages. */
export default function ToolsMenu() {
	const [open, setOpen] = useState(false);
	const { look, setLook } = useTheme();
	const original = look === "original";
	// Grain belongs to the background on screen: each scene keeps its own.
	const { id: shown, prefs, animated } = useActiveBackground();
	const [params, setParams] = useSearchParams();
	const reducedMotion = useReducedMotion();
	const motion = animated ?? !reducedMotion;
	const toggleMotion = useMotionToggle(motion);
	const print = printFor(prefs, shown);
	const otherPrint = print === "fine" ? "coarse" : "fine";

	// A lingering ?grain= from the lab would otherwise outrank this choice.
	function pick(scene: string) {
		setGrainPrefs({ scene });
		if (params.has("grain") || params.has("motion")) {
			setParams(
				(current) => {
					const next = new URLSearchParams(current);
					next.delete("grain");
					next.delete("motion");
					return next;
				},
				{ replace: true },
			);
		}
	}

	return (
		<Popover.Root open={open} onOpenChange={setOpen}>
			<Popover.Trigger asChild>
				<button
					type="button"
					aria-label="Settings"
					title="Settings"
					className="flex size-11 items-center justify-center text-ink-faint transition-colors hover:bg-dye-tint hover:text-foreground sm:size-9"
				>
					<Settings2 size={17} />
				</button>
			</Popover.Trigger>
			<Popover.Portal>
				<Popover.Content
					align="end"
					sideOffset={12}
					collisionPadding={16}
					aria-label="Settings"
					className="z-50 max-h-[calc(100svh-6rem)] w-72 overflow-y-auto border border-line bg-paper-raised p-1.5 shadow-lift outline-none motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:slide-in-from-top-1"
				>
					<p className="eyebrow px-3 pb-1.5 pt-2">Theme</p>
					<div role="radiogroup" aria-label="Theme" className="flex flex-col">
						{LOOKS.map(({ id, name, note }) => (
							// biome-ignore lint/a11y/useSemanticElements: a styled menu row
							<button
								key={id}
								type="button"
								role="radio"
								aria-checked={look === id}
								onClick={() => setLook(id)}
								className="flex min-h-13 w-full items-center gap-3.5 px-3 py-2 text-left transition-colors hover:bg-paper-sunken"
							>
								<Swatch look={id} chosen={look === id} />
								<span className="min-w-0 leading-tight">
									<span
										className={cn(
											"block text-[15px] font-medium",
											look === id ? "text-foreground" : "text-ink-soft",
										)}
									>
										{name}
									</span>
									<span className="mt-0.5 block text-xs text-ink-faint">
										{note}
									</span>
								</span>
							</button>
						))}
					</div>
					{original && (
						<>
							<p className="eyebrow mt-1 border-t border-line px-3 pb-1 pt-3">
								Background
							</p>
							<div
								role="radiogroup"
								aria-label="Background"
								className="flex flex-col"
							>
								{BACKGROUNDS.map(({ id, name }) => (
									// biome-ignore lint/a11y/useSemanticElements: a styled menu row
									<button
										key={id}
										type="button"
										role="radio"
										aria-checked={prefs.scene === id}
										onClick={() => pick(id)}
										className={cn(row, prefs.scene === id && "text-foreground")}
									>
										<span>{name}</span>
										{prefs.scene === id && (
											<Check className="size-3.5 text-dye-deep" aria-hidden />
										)}
									</button>
								))}
							</div>
						</>
					)}
					<button
						type="button"
						role="switch"
						aria-checked={motion}
						onClick={toggleMotion}
						className={cn(row, "mt-1 border-t border-line")}
					>
						Motion
						<span>{motion ? "on" : "off"}</span>
					</button>
					{original && !isPanorama(shown) && (
						<button
							type="button"
							onClick={() => setPrint(shown, otherPrint)}
							aria-label={`Grain: ${print}. Switch to ${otherPrint}.`}
							className={row}
						>
							Grain
							<span>{print}</span>
						</button>
					)}
					<nav className="mt-1 flex flex-col border-t border-line pt-1">
						{original && (
							<Link
								to="/backgrounds"
								onClick={() => setOpen(false)}
								className={row}
							>
								Preview backgrounds
							</Link>
						)}
						<Link to="/dev" onClick={() => setOpen(false)} className={row}>
							Dev tools
						</Link>
					</nav>
				</Popover.Content>
			</Popover.Portal>
		</Popover.Root>
	);
}
