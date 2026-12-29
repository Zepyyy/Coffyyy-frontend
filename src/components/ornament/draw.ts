import type { LookId, Side } from "@/looks/looks";
import { DYED, type Ground, THREADS } from "./inks";
import { type Hoop, sew, type Stroke } from "./stitches";
import type { Piece } from "./types";
import { embroider, type Threads } from "./whitework";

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
	/** The emerald cherry has come undone, so it is sewn in white. */
	loose?: boolean;
};

/**
 * One planting in its three threads: as it is made, with the emerald cherry
 * undone, and dyed. Stroke for stroke the same, only the colours differ.
 */
export type Planting = Record<"kept" | "loose" | "dyed", () => Hoop>;

/** A piece of ornament that can be made little by little. */
export type Work = {
	ms: number;
	/** Bring it from `from` to `to`, both 0 (nothing) to 1 (finished). */
	advance: (ctx: CanvasRenderingContext2D, from: number, to: number) => void;
	planting?: Planting;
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
		case "whitework": {
			const threads = THREADS[ground][side];
			const dyed = DYED[ground][side];
			const plant = (t: Threads) => {
				let hoop: Hoop | undefined;
				return () => {
					hoop ??= embroider(piece, W, H, t, { gutter, accent });
					return hoop;
				};
			};
			const planting: Planting = {
				kept: plant(threads),
				loose: plant({ ...threads, emerald: threads.white }),
				dyed: plant({ ...dyed, emerald: dyed.white }),
			};
			const hoop = setting.loose ? planting.loose() : planting.kept();
			return { ...stitched(hoop.strokes), planting };
		}
		default:
			return null;
	}
}
