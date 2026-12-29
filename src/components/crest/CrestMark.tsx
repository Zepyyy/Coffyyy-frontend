import { useEffect, useRef } from "react";
import { useActiveBackground } from "@/components/grain/useActiveBackground";
import { sew } from "@/components/ornament/stitches";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTheme } from "@/contexts/ThemeContext";
import { CLOTHS } from "@/lib/cloths";
import type { Crest } from "@/lib/crests";
import { cn } from "@/lib/utils";
import { DRAWING_SIZE, embroiderDrawing, dyedThread } from "./drawings";

const SEWING_MS = 1300;
/** Drawings already sewn this visit: they only sew themselves in once. */
const seen = new Set<string>();

/**
 * A bean's crest, sewn onto the page in its own dyed thread. The cloth itself
 * is only for bags. The bean's name is always written beside it.
 */
export default function CrestMark({
	crest,
	loved = false,
	still = false,
	className,
}: {
	/** Undefined while loading. */
	crest: Crest | undefined;
	/** A bean you love earns the emerald. */
	loved?: boolean;
	/** Already sewn: one of many to choose from. */
	still?: boolean;
	className?: string;
}) {
	const canvas = useRef<HTMLCanvasElement>(null);
	const { theme } = useTheme();
	const { animated } = useActiveBackground();
	const reduced = useReducedMotion();
	const moving = useRef(false);
	useEffect(() => {
		moving.current = animated ?? !reduced;
	}, [animated, reduced]);

	useEffect(() => {
		const element = canvas.current;
		const ctx = element?.getContext("2d");
		if (!element || !ctx || !crest) return;
		// Drawn at the size it shows, or the threads turn to noise when small.
		const size = Math.round(
			element.clientHeight * Math.min(2, devicePixelRatio || 1),
		);
		element.width = size;
		element.height = size;
		ctx.scale(size / DRAWING_SIZE, size / DRAWING_SIZE);
		const strokes = embroiderDrawing(
			crest.drawing,
			dyedThread(CLOTHS[crest.cloth], theme),
			loved,
		);
		const key = `${crest.drawing} ${crest.cloth}`;
		if (still || !moving.current || seen.has(key)) {
			sew(ctx, strokes, 0, strokes.length);
			return;
		}
		let done = 0;
		let start = 0;
		let frame = requestAnimationFrame(function step(now) {
			start ||= now;
			const t = Math.min(1, (now - start) / SEWING_MS);
			const next = Math.ceil(strokes.length * (1 - (1 - t) ** 2.2));
			sew(ctx, strokes, done, next);
			done = next;
			if (t < 1) frame = requestAnimationFrame(step);
			else seen.add(key);
		});
		return () => cancelAnimationFrame(frame);
	}, [crest, loved, still, theme]);

	return (
		<canvas
			ref={canvas}
			data-crest
			width={1}
			height={1}
			className={cn("aspect-square shrink-0", className)}
			aria-hidden
		/>
	);
}
