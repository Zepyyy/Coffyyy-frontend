import type { LookId, Side } from "@/looks/looks";
import { type Ground, THREADS } from "./inks";
import { sew, type Stroke } from "./stitches";
import type { Piece } from "./types";
import { embroider } from "./whitework";

export type Setting = {
	piece: Piece;
	ground: Ground;
	side: Side;
	W: number;
	H: number;
	/** Bare width beside the journal column, for `margins`. */
	gutter: number;
	/** Keep the look's one spot of accent colour. */
	accent: boolean;
	/** Device pixels per css pixel. */
	ratio: number;
};
/** A piece of ornament that can be made little by little. */
export type Work = {
	ms: number;
	/** Bring it from `from` to `to`, both 0 (nothing) to 1 (finished). */
	advance: (ctx: CanvasRenderingContext2D, from: number, to: number) => void;
};

/** Quick at first, then settling. */
const settle = (t: number) => 1 - (1 - t) ** 2.2;

const stitched = (strokes: Stroke[]): Work => ({
	ms: 2200,
	advance: (ctx, from, to) =>
		sew(
			ctx,
			strokes,
			Math.ceil(strokes.length * settle(from)),
			Math.ceil(strokes.length * settle(to)),
		),
});

/** Null when the look has no ornament of its own. */
export function makeWork(look: LookId, setting: Setting): Work | null {
	const { piece, ground, side, W, H, gutter, accent } = setting;
	switch (look) {
		case "whitework":
			return stitched(
				embroider(piece, W, H, THREADS[ground][side], { gutter, accent }),
			);
		default:
			return null;
	}
}
