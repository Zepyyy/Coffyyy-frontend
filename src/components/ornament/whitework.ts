import { type Curve, Hoop, type Thread } from "./stitches";

/** The thread box for one cloth: its white and its one emerald. */
export type Threads = {
	white: Thread;
	emerald: Thread;
	/** Stems and leaves, and lavender florets. White unless they are dyed. */
	green?: Thread;
	violet?: Thread;
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

import type { Piece } from "./types";

/** Home's cloth: a coffee branch reaching in from the right hem. */
function cover(hoop: Hoop, W: number, H: number, t: Threads) {
	const narrow = W < 560;
	// Where the greeting ends and the branch may begin.
	const tip = Math.min(W * 0.8, Math.max(W * 0.56, 545));
	const branch: Curve = narrow
		? [
				[W + 18, H * 0.03],
				[W * 0.8, H * 0.17],
				[W * 0.55, H * 0.26],
				[W * 0.2, H * 0.16],
			]
		: [
				[W + 26, H * 0.06],
				[W * 0.88, H * 0.34],
				[mix(tip, W, 0.5), H * 0.66],
				[tip, H * 0.64],
			];
	const leaf = narrow ? 50 : Math.min(104, H * 0.29, (W - tip) * 0.26);
	if (!narrow)
		for (const [x, lean, h, s] of [
			[0.985, 0.02, 0.62, 1.05],
			[0.945, -0.025, 0.72, 1.2],
			[0.9, -0.055, 0.5, 0.95],
		])
			hoop.lavender(
				[
					[W * x, H + 6],
					[W * x, H * (1 - h * 0.4)],
					[W * (x + lean * 0.5), H * (1 - h * 0.7)],
					[W * (x + lean), H * (1 - h)],
				],
				s,
				t.violet ?? t.white,
				t.green ?? t.white,
			);
	hoop.branch(branch, {
		nodes: narrow || W < 800 ? 4 : 5,
		leaf,
		thread: t.white,
		green: t.green,
		accent: t.emerald,
		accentAt: 2,
	});
}

/** The page's surround: a branch climbs one margin, another hangs in the other. */
function margins(
	hoop: Hoop,
	W: number,
	H: number,
	t: Threads,
	gutter: number,
	accent: boolean,
) {
	if (gutter < 96) return;
	const leaf = Math.min(98, gutter * 0.46);
	const mid = gutter * 0.46;
	const sway = gutter * 0.16;
	hoop.branch(
		[
			[mid - sway * 1.6, H + 30],
			[mid + sway * 1.5, H * 0.78],
			[mid - sway * 1.7, H * 0.55],
			[mid + sway * 0.4, H * 0.3],
		],
		{
			nodes: Math.max(4, Math.round((H * 0.7) / (leaf * 1.12))),
			leaf,
			thread: t.white,
			green: t.green,
		},
	);
	hoop.branch(
		[
			[W - mid + sway * 1.8, -24],
			[W - mid - sway * 1.4, H * 0.2],
			[W - mid + sway * 1.6, H * 0.38],
			[W - mid - sway * 0.3, H * 0.6],
		],
		{
			nodes: Math.max(4, Math.round((H * 0.6) / (leaf * 1.12))),
			leaf,
			thread: t.white,
			green: t.green,
			accent: accent ? t.emerald : undefined,
			accentAt: 3,
		},
	);
	const s = Math.min(1.15, gutter / 190);
	for (const [x, lean, h] of [
		[0.24, -0.1, 150],
		[0.46, 0.02, 205],
		[0.68, 0.13, 165],
	])
		hoop.lavender(
			[
				[W - gutter * (0.5 + (x - 0.46) * 0.45), H + 8],
				[W - gutter * (0.5 + (x - 0.46) * 0.6), H - h * 0.4 * s],
				[W - gutter * (x + lean * 0.3 + 0.02), H - h * 0.7 * s],
				[W - gutter * (x + lean + 0.02), H - h * s],
			],
			s,
			t.violet ?? t.white,
			t.green ?? t.white,
		);
}

/** A single sprig for quiet corners: empty states, a saved brew. */
function sprig(hoop: Hoop, W: number, H: number, t: Threads, accent: boolean) {
	hoop.branch(
		[
			[W * 0.06, H * 0.8],
			[W * 0.32, H * 0.42],
			[W * 0.6, H * 0.34],
			[W * 0.88, H * 0.5],
		],
		{
			nodes: 4,
			leaf: Math.min(W * 0.24, H * 0.52),
			thread: t.white,
			green: t.green,
			accent: accent ? t.emerald : undefined,
			accentAt: 2,
			taper: 0.7,
		},
	);
}

/** Three lavender stalks, the other maker's mark on the bags. */
function posy(hoop: Hoop, W: number, H: number, t: Threads, accent: boolean) {
	const s = H / 150;
	for (const [lean, h] of [
		[-0.3, 0.84],
		[0.3, 0.8],
		[0.02, 1],
	])
		hoop.lavender(
			[
				[W * (0.5 + lean * 0.12), H],
				[W * (0.5 + lean * 0.2), H * (1 - h * 0.4)],
				[W * (0.5 + lean * 0.62), H * (1 - h * 0.7)],
				[W * (0.5 + lean), H * (1.04 - h)],
			],
			s,
			t.violet ?? t.white,
			t.green ?? t.white,
		);
	if (accent) hoop.berry([W * 0.5, H * 0.86], 5.4 * s, 0.6, t.emerald);
}

export function embroider(
	pattern: Piece,
	W: number,
	H: number,
	threads: Threads,
	{ gutter = 0, accent = true }: { gutter?: number; accent?: boolean } = {},
) {
	const hoop = new Hoop(pattern === "cover" ? 11 : 7);
	if (pattern === "cover") cover(hoop, W, H, threads);
	else if (pattern === "sprig") sprig(hoop, W, H, threads, accent);
	else if (pattern === "posy") posy(hoop, W, H, threads, accent);
	else margins(hoop, W, H, threads, gutter, accent);
	return hoop;
}
