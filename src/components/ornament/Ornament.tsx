import { useEffect, useRef, useState } from "react";
import { backgroundFrame } from "@/components/grain/engine";
import { useTheme } from "@/contexts/ThemeContext";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { cn } from "@/lib/utils";
import type { LookId } from "@/looks/looks";
import EmeraldCherry, {
	type Hanging,
} from "@/components/emerald/EmeraldCherry";
import {
	type Garden,
	isLoose,
	plant,
	uproot,
} from "@/components/emerald/garden";
import { makeWork, type Work } from "./draw";
import type { Ground } from "./inks";
import type { Piece } from "./types";

/** Pieces already made this visit: these only make themselves once. */
const made = new Set<string>();

type OrnamentProps = {
	piece: Piece;
	ground?: Ground;
	/** Keep the look's one spot of accent colour. */
	accent?: boolean;
	/** undefined follows the device; booleans are an explicit choice. */
	animated?: boolean;
	/** Make it afresh every time it mounts, not once per visit. */
	replay?: boolean;
	/** Another look's ornament than the page's, for the settings swatches. */
	look?: LookId;
	className?: string;
};

/** A piece of the look's ornament, made to fit its box. Decoration only. */
export default function Ornament(props: OrnamentProps) {
	const theme = useTheme();
	const look = props.look ?? theme.look;
	if (look === "original") return null;
	return <Drawn {...props} look={look} />;
}

function Drawn({
	piece,
	ground = "page",
	accent = true,
	animated,
	replay = false,
	look,
	className,
}: OrnamentProps & { look: LookId }) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const { theme: side } = useTheme();
	const reduced = useReducedMotion();
	const moving = animated ?? !reduced;
	const settings = useRef(moving);
	const [hanging, setHanging] = useState<Hanging | null>(null);
	useEffect(() => {
		settings.current = moving;
	}, [moving]);

	useEffect(() => {
		const element = canvas.current;
		const box = element?.parentElement;
		const ctx = element?.getContext("2d");
		if (!element || !box || !ctx) return;
		let frame = 0;
		let size = "";
		let garden: Garden | null = null;
		/** Whitework's branches can be dyed, starting from their cherry. */
		const tend = (work: Work, ratio: number, growing: boolean) => {
			if (garden) uproot(garden);
			garden = null;
			if (!work.planting || (piece !== "cover" && piece !== "margins")) return;
			garden = plant({
				canvas: element,
				ctx,
				planting: work.planting,
				side,
				ratio,
				growing,
			});
			if (!growing) hang();
		};
		const hang = () => {
			if (garden?.cherry) setHanging({ garden, cherry: garden.cherry });
		};
		const draw = () => {
			const W = box.clientWidth;
			const H = box.clientHeight;
			if (!W || !H || size === `${W}x${H}`) return;
			const first = size === "";
			size = `${W}x${H}`;
			cancelAnimationFrame(frame);
			const ratio = Math.min(2, window.devicePixelRatio || 1);
			element.width = Math.round(W * ratio);
			element.height = Math.round(H * ratio);
			ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
			const work = makeWork(look, {
				piece,
				ground,
				side,
				W,
				H,
				gutter: W < 640 ? 0 : backgroundFrame(W, { x: 0, y: 0, w: W, h: H }).x,
				accent,
				ratio,
				loose: isLoose(),
			});
			if (!work) return;
			const key = `${look} ${piece}`;
			if (!first || !settings.current || (!replay && made.has(key))) {
				work.advance(ctx, 0, 1);
				tend(work, ratio, false);
				return;
			}
			tend(work, ratio, true);
			let done = 0;
			let start = 0;
			const step = (now: number) => {
				start ||= now;
				const t = Math.min(1, (now - start) / work.ms);
				work.advance(ctx, done, t);
				done = t;
				if (t < 1) frame = requestAnimationFrame(step);
				else {
					made.add(key);
					if (garden) garden.growing = false;
					hang();
				}
			};
			frame = requestAnimationFrame(step);
		};
		const observer = new ResizeObserver(draw);
		observer.observe(box);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			if (garden) uproot(garden);
			setHanging(null);
		};
	}, [piece, ground, accent, look, side, replay]);

	return (
		<>
			<canvas
				ref={canvas}
				aria-hidden
				className={cn(
					"pointer-events-none absolute inset-0 size-full",
					className,
				)}
			/>
			{hanging && <EmeraldCherry {...hanging} still={!moving} />}
		</>
	);
}
