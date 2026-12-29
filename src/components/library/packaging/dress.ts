import { embroiderDrawing, threadOn } from "@/components/crest/drawings";
import { sew } from "@/components/ornament/stitches";
import type { LookId } from "@/looks/looks";
import { CLOTHS } from "@/lib/cloths";
import type { Crest } from "@/lib/crests";
import { contrast, mix } from "@/lib/hex";
import type { Beans } from "@/types/BeanTypes";

export type Ink = {
	cloth: string;
	title: string;
	small: string;
};
const PALE = { title: "#ffffff", small: "#f3effa" };
const DARK = { title: "#241a3c", small: "#33284d" };

/** A cloth, lettered in whichever ink reads best on it. */
function inkOn(cloth: string): Ink {
	const letters =
		contrast(PALE.title, cloth) > contrast(DARK.title, cloth) ? PALE : DARK;
	return { cloth, ...letters };
}

export type Dress = {
	look: LookId;
	display: string;
	text: string;
	/** What the folds and highlights are tinted with. */
	dark: string;
	light: string;
	ink: (crest: Crest) => Ink;
	/** The crest, on a square of `DRAWING_SIZE`. */
	decorate: (
		ctx: CanvasRenderingContext2D,
		ink: Ink,
		bean: Beans,
		crest: Crest,
	) => void;
};

/** How the current look prints its coffee bags. */
export function currentDress(): Dress {
	const root = document.documentElement;
	const css = getComputedStyle(root);
	const read = (name: string) => css.getPropertyValue(name).trim();
	const look = root.dataset.look as LookId;
	const warm = look === "original";
	return {
		look,
		display: read("--face-display"),
		text: read("--face-text"),
		dark: warm ? "#24190e" : "#1e1533",
		light: warm ? "#fff8e7" : "#ffffff",
		// The original journal's paper is a little sunburnt.
		ink: ({ cloth }) =>
			inkOn(warm ? mix(CLOTHS[cloth], "#4a3018", 0.18) : CLOTHS[cloth]),
		decorate(ctx, ink, bean, { drawing }) {
			const strokes = embroiderDrawing(
				drawing,
				threadOn(ink.cloth),
				bean.status === "Excellent",
			);
			sew(ctx, strokes, 0, strokes.length);
		},
	};
}
