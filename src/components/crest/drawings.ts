/**
 * What a bean tastes of, embroidered: one drawing per flavour, on a cloth of
 * 120 by 120. Each is told apart by its outline first, since at card size that
 * is all there is to see.
 */
import {
	along,
	type Curve,
	Hoop,
	type Point,
	type Stroke,
	type Thread,
} from "@/components/ornament/stitches";
import { contrast, mix } from "@/lib/hex";

type Draw = (hoop: Hoop, thread: Thread) => void;

const TAU = Math.PI * 2;
const UP = -Math.PI / 2;

/** A smooth closed outline through `points`. */
function round(points: Point[], steps = 7): Point[] {
	const n = points.length;
	return points.flatMap((b, i) => {
		const a = points[(i + n - 1) % n];
		const c = points[(i + 1) % n];
		const d = points[(i + 2) % n];
		return Array.from({ length: steps }, (_, step): Point => {
			const t = step / steps;
			const at = (k: 0 | 1) =>
				0.5 *
				(2 * b[k] +
					(c[k] - a[k]) * t +
					(2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t ** 2 +
					(3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
			return [at(0), at(1)];
		});
	});
}

const ellipse = (
	[x, y]: Point,
	rx: number,
	ry: number,
	turn = 0,
	from = 0,
	to = TAU,
): Point[] =>
	Array.from({ length: 33 }, (_, i) => {
		const a = from + ((to - from) * i) / 32;
		const u = Math.cos(a) * rx;
		const v = Math.sin(a) * ry;
		return [
			x + u * Math.cos(turn) - v * Math.sin(turn),
			y + u * Math.sin(turn) + v * Math.cos(turn),
		];
	});

/** The part of a shape on one side of a curve that runs top to bottom. */
function split(outline: Point[], seam: (y: number) => number, side: 1 | -1) {
	return outline.map(([x, y]): Point => {
		const edge = seam(y) + side * 1.1;
		return [side > 0 ? Math.max(x, edge) : Math.min(x, edge), y];
	});
}

/** A seam in the shadow colour over a filled shape. */
function seam(hoop: Hoop, curve: Curve, thread: Thread, width = 1.5) {
	for (let i = 0; i < 16; i++)
		hoop.line(
			along(curve, i / 16),
			along(curve, (i + 1) / 16),
			width,
			thread[0],
		);
}

function twig(hoop: Hoop, a: Point, b: Point, bend: number, thread: Thread) {
	const mid: Point = [(a[0] + b[0]) / 2 + bend, (a[1] + b[1]) / 2];
	hoop.stem([a, mid, mid, b], thread, 2.4, 2);
}

/** A stone fruit: two cheeks that meet at a cleft, and its leaves. */
const stoneFruit =
	(rx: number, ry: number): Draw =>
	(hoop, t) => {
		const body = ellipse([60, 68], rx, ry);
		const cleft = (y: number) => 53 + 13 * Math.sin(((y - 28) / 84) * Math.PI);
		hoop.fill(split(body, cleft, -1), 0.95, t, 0.65);
		hoop.fill(split(body, cleft, 1), -0.5, t);
		twig(hoop, [57, 34], [63, 14], -2, t);
		hoop.leaf([62, 22], -0.28, 42, 9.5, t, 0.16);
		hoop.leaf([60, 24], Math.PI + 0.42, 27, 6.5, t, -0.14);
	};

const apple: Draw = (hoop, t) => {
	const body = round([
		[60, 40],
		[78, 33],
		[98, 47],
		[98, 74],
		[82, 102],
		[69, 107],
		[60, 103],
		[51, 107],
		[38, 102],
		[22, 74],
		[22, 47],
		[42, 33],
	]);
	hoop.fill(
		split(body, () => 60, -1),
		1.25,
		t,
		0.65,
	);
	hoop.fill(
		split(body, () => 60, 1),
		-1.25,
		t,
	);
	twig(hoop, [60, 43], [66, 13], -4, t);
	hoop.leaf([64, 26], -0.42, 37, 9.5, t, 0.16);
};

const pear: Draw = (hoop, t) => {
	const body = round([
		[60, 27],
		[70, 33],
		[74, 52],
		[88, 70],
		[91, 90],
		[76, 108],
		[60, 111],
		[44, 108],
		[29, 90],
		[32, 70],
		[46, 52],
		[50, 33],
	]);
	const middle = (y: number) => 60 + 5 * Math.sin((y - 27) / 27);
	hoop.fill(split(body, middle, -1), 1.05, t, 0.65);
	hoop.fill(split(body, middle, 1), -1.05, t);
	twig(hoop, [60, 30], [66, 9], -3, t);
	hoop.leaf([64, 19], -0.1, 37, 9, t, 0.2);
};

const fig: Draw = (hoop, t) => {
	const half = (y: number) => {
		const s = (y - 24) / 86;
		return (
			40 * Math.sin(Math.PI * Math.min(1, s ** 1.55)) ** 0.72 + 4 * (1 - s)
		);
	};
	// Five ribs that part at the foot, as a ripe one does.
	for (let i = 0; i < 5; i++) {
		const edge = (k: number) => Math.sin(((k / 5) * 2 - 1) * (Math.PI / 2));
		const rows = Array.from({ length: 24 }, (_, r) => 24 + (r / 23) * 86);
		const side = (k: number, gap: number) =>
			rows.map((y): Point => [60 + half(y) * edge(k) + gap, y]);
		hoop.fill(
			[...side(i, 0.9), ...side(i + 1, -0.9).reverse()],
			i < 2 ? 0.75 : i > 2 ? -0.75 : 0,
			t,
			i < 2 ? 0.6 : 1,
		);
	}
	twig(hoop, [60, 27], [54, 10], 3, t);
	hoop.leaf([57, 20], -0.25, 36, 9, t, 0.18);
};

const strawberry: Draw = (hoop, t) => {
	const body = round([
		[60, 36],
		[82, 33],
		[98, 47],
		[93, 72],
		[76, 98],
		[60, 112],
		[44, 98],
		[27, 72],
		[22, 47],
		[38, 33],
	]);
	hoop.fill(body, 0.32, t, 0.85);
	for (const [x, y] of [
		[41, 55],
		[60, 57],
		[79, 55],
		[33, 70],
		[50, 72],
		[70, 72],
		[87, 68],
		[42, 87],
		[60, 88],
		[78, 86],
		[60, 102],
	])
		for (const o of [-0.8, 0.8])
			hoop.line([x + o, y - 2.4], [x + o * 0.4, y + 2.6], 2, t[0]);
	for (const a of [0.25, 0.85, 1.57, 2.3, 2.9])
		hoop.leaf([60, 32], a, a === 1.57 ? 19 : 29, 6.5, t, 0);
	twig(hoop, [60, 33], [68, 11], -4, t);
};

/** Raspberries and their like: a cone of small beads. */
const bramble: Draw = (hoop, t) => {
	const rows = [3, 4, 5, 4, 3, 2, 1];
	for (const [r, n] of rows.entries())
		for (let i = 0; i < n; i++)
			hoop.berry(
				[60 + (i - (n - 1) / 2) * 14.5, 42 + r * 11],
				7.8,
				0.7,
				t,
				false,
			);
	for (const a of [0.1, 0.75, 2.4, 3.05]) hoop.leaf([60, 34], a, 31, 6.5, t, 0);
	twig(hoop, [60, 34], [54, 10], 3, t);
};

const cherry: Draw = (hoop, t) => {
	twig(hoop, [38, 72], [68, 14], -5, t);
	twig(hoop, [84, 80], [68, 14], 7, t);
	hoop.leaf([68, 16], 0.28, 42, 10, t, 0.16);
	hoop.berry([37, 87], 20, 0.7, t, false);
	hoop.berry([85, 92], 20, 0.7, t, false);
	seam(
		hoop,
		[
			[30, 73],
			[36, 77],
			[41, 77],
			[46, 72],
		],
		t,
	);
	seam(
		hoop,
		[
			[78, 78],
			[84, 82],
			[89, 82],
			[94, 77],
		],
		t,
	);
};

const blueberry: Draw = (hoop, t) => {
	hoop.leaf([58, 46], -0.62, 48, 11, t, 0.14);
	hoop.leaf([58, 46], Math.PI + 0.55, 45, 11, t, -0.14);
	const spots: Array<[Point, number]> = [
		[[39, 66], 19],
		[[82, 67], 19],
		[[60, 92], 20],
	];
	for (const [[x, y], r] of spots) {
		hoop.berry([x, y], r, 0.5, t, false);
		for (let i = 0; i < 5; i++) {
			const a = (i * TAU) / 5 + 0.3;
			hoop.line(
				[x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4],
				[x + Math.cos(a) * 7.6, y + Math.sin(a) * 7.6],
				2.6,
				t[0],
			);
		}
	}
};

const grape: Draw = (hoop, t) => {
	hoop.leaf([60, 30], -0.18, 42, 12, t, 0.16);
	hoop.leaf([60, 30], Math.PI + 0.3, 36, 10, t, -0.16);
	for (const [r, n] of [4, 3, 4, 3, 2, 1].entries())
		for (let i = 0; i < n; i++)
			hoop.berry(
				[60 + (i - (n - 1) / 2) * 17, 43 + r * 12.6],
				9,
				0.6,
				t,
				false,
			);
	twig(hoop, [60, 34], [56, 9], 3, t);
};

/** A round slice: segments inside a rind. */
const citrus: Draw = (hoop, t) => {
	for (let i = 0; i < 40; i++) {
		const a = (i / 40) * TAU;
		const b = a + 0.24;
		hoop.stem(
			[
				[60 + Math.cos(a) * 48, 60 + Math.sin(a) * 48],
				[60 + Math.cos(a) * 48, 60 + Math.sin(a) * 48],
				[60 + Math.cos(b) * 48, 60 + Math.sin(b) * 48],
				[60 + Math.cos(b) * 48, 60 + Math.sin(b) * 48],
			],
			t,
			2.6,
			2.6,
		);
	}
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * TAU + 0.2;
		const rim = ellipse([60, 60], 40, 40, 0, a - 0.31, a + 0.31);
		hoop.fill(
			[[60 + Math.cos(a) * 7, 60 + Math.sin(a) * 7], ...rim],
			a + 0.35,
			t,
			Math.sin(a) > 0.3 ? 0.65 : 1,
		);
	}
};

const lychee: Draw = (hoop, t) => {
	const cluster: Array<[Point, number]> = [
		[[40, 70], 23],
		[[84, 82], 23],
	];
	twig(hoop, [42, 50], [66, 12], -3, t);
	twig(hoop, [82, 60], [66, 12], 6, t);
	hoop.leaf([66, 14], 0.12, 44, 9, t, 0.16);
	hoop.leaf([64, 16], Math.PI - 0.1, 38, 8, t, -0.16);
	for (const [[x, y], r] of cluster) {
		for (let ring = 3; ring >= 0; ring--)
			for (let i = 0; i < Math.max(1, ring * 6); i++) {
				const a = (i / Math.max(1, ring * 6)) * TAU + ring * 0.4;
				const d = (ring / 3) * (r - 3);
				hoop.knot([x + Math.cos(a) * d, y + Math.sin(a) * d], 2.7, t);
			}
	}
};

const pineapple: Draw = (hoop, t) => {
	const body = ellipse([60, 78], 26, 34);
	hoop.fill(body, 0.6, t, 0.85);
	for (let i = -3; i <= 3; i++)
		for (const side of [-1, 1]) {
			const inside = (s: number): Point => [
				60 + side * (s * 24 + i * 6.5),
				78 + s * 24 - i * 6.5,
			];
			const points = Array.from({ length: 25 }, (_, k) => inside(k / 12 - 1));
			for (let k = 0; k < 24; k++) {
				const [x, y] = points[k];
				if (((x - 60) / 25) ** 2 + ((y - 78) / 33) ** 2 < 1)
					hoop.line(points[k], points[k + 1], 1.5, t[0]);
			}
		}
	for (const [a, l] of [
		[-0.35, 31],
		[-2.8, 31],
		[-0.85, 37],
		[-2.3, 37],
		[UP, 39],
	])
		hoop.leaf([60, 47], a, l, 5.6, t, 0);
};

const blossom: Draw = (hoop, t) => {
	hoop.leaf([72, 82], 0.7, 40, 9, t, 0.12);
	hoop.leaf([48, 82], Math.PI - 0.7, 40, 9, t, -0.12);
	for (let i = 0; i < 5; i++) {
		const a = UP + (i / 5) * TAU;
		const cx = 60 + Math.cos(a) * 25;
		const cy = 56 + Math.sin(a) * 25;
		const petal = round([
			[60 + Math.cos(a) * 7, 56 + Math.sin(a) * 7],
			[cx + Math.cos(a + 1.5) * 14, cy + Math.sin(a + 1.5) * 14],
			[cx + Math.cos(a + 0.5) * 21, cy + Math.sin(a + 0.5) * 21],
			[cx + Math.cos(a) * 17, cy + Math.sin(a) * 17],
			[cx + Math.cos(a - 0.5) * 21, cy + Math.sin(a - 0.5) * 21],
			[cx + Math.cos(a - 1.5) * 14, cy + Math.sin(a - 1.5) * 14],
		]);
		hoop.fill(petal, a + 0.25, t, i > 0 && i < 4 ? 0.75 : 1);
	}
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * TAU;
		hoop.line(
			[60 + Math.cos(a) * 3, 56 + Math.sin(a) * 3],
			[60 + Math.cos(a) * 13, 56 + Math.sin(a) * 13],
			1.5,
			t[0],
		);
		hoop.knot([60 + Math.cos(a) * 14, 56 + Math.sin(a) * 14], 1.3, t);
	}
};

/** The orchid, and the two long pods it leaves. */
const vanilla: Draw = (hoop, t) => {
	hoop.stem(
		[
			[72, 44],
			[92, 62],
			[86, 92],
			[66, 112],
		],
		t,
		5.5,
		3,
	);
	hoop.stem(
		[
			[76, 42],
			[106, 56],
			[106, 86],
			[92, 110],
		],
		t,
		5.5,
		3,
	);
	for (const [a, l, w] of [
		[UP, 37, 9],
		[UP + 1.2, 37, 9],
		[UP - 1.2, 37, 9],
		[UP + 2.35, 35, 9],
		[UP - 2.35, 35, 9],
	])
		hoop.leaf([48, 48], a, l, w, t, 0.05);
	hoop.fill(ellipse([48, 58], 9, 13), 0.2, t);
	seam(
		hoop,
		[
			[48, 48],
			[47, 54],
			[47, 60],
			[48, 68],
		],
		t,
		2,
	);
};

const cocoa: Draw = (hoop, t) => {
	// A ribbed pod, hanging at a slant.
	for (let i = 0; i < 5; i++) {
		const edge = (k: number) => Math.sin(((k / 5) * 2 - 1) * (Math.PI / 2));
		const side = (k: number, gap: number) =>
			Array.from({ length: 24 }, (_, r): Point => {
				const s = r / 23;
				const v = (s - 0.5) * 88;
				const u = 25 * Math.sin(Math.PI * s ** 0.88) ** 0.7 * edge(k) + gap;
				return [
					60 + u * Math.cos(0.42) - v * Math.sin(0.42),
					66 + u * Math.sin(0.42) + v * Math.cos(0.42),
				];
			});
		hoop.fill(
			[...side(i, 0.9), ...side(i + 1, -0.9).reverse()],
			0.42 + (i < 2 ? 0.7 : i > 2 ? -0.7 : 0),
			t,
			i < 2 ? 0.6 : 1,
		);
	}
	twig(hoop, [77, 27], [88, 8], -2, t);
	hoop.leaf([84, 15], Math.PI - 0.1, 44, 10, t, -0.18);
};

/** A nut in its husk. */
const hazelnut: Draw = (hoop, t) => {
	const nut = round([
		[60, 112],
		[82, 100],
		[91, 78],
		[84, 58],
		[60, 52],
		[36, 58],
		[29, 78],
		[38, 100],
	]);
	hoop.fill(
		split(nut, () => 60, -1),
		1.35,
		t,
		0.65,
	);
	hoop.fill(
		split(nut, () => 60, 1),
		-1.35,
		t,
	);
	for (const [a, l] of [
		[0.42, 40],
		[0.95, 32],
		[UP + Math.PI, 27],
		[2.19, 32],
		[2.72, 40],
	])
		hoop.leaf([60, 42], a, l, 8.5, t, 0);
	twig(hoop, [60, 44], [68, 14], -3, t);
	hoop.leaf([66, 23], -0.1, 40, 11, t, 0.16);
};

const almond: Draw = (hoop, t) => {
	for (const [x, y, turn, size] of [
		[43, 62, -0.42, 1],
		[82, 72, 0.38, 0.86],
	]) {
		const put = ([u, v]: Point): Point => [
			x + (u * Math.cos(turn) - v * Math.sin(turn)) * size,
			y + (u * Math.sin(turn) + v * Math.cos(turn)) * size,
		];
		const nut = round([
			[0, -44],
			[13, -24],
			[23, 6],
			[17, 31],
			[0, 41],
			[-17, 31],
			[-23, 6],
			[-13, -24],
		]).map(put);
		hoop.fill(nut, turn + 1.35, t);
		for (const u of [-10, 0, 10])
			seam(
				hoop,
				[
					put([u * 0.25, -32]),
					put([u * 0.9, -10]),
					put([u * 1.25, 10]),
					put([u * 0.7, 30]),
				],
				t,
				1.3,
			);
	}
};

const honeycomb: Draw = (hoop, t) => {
	const cells: Point[] = [
		[60, 60],
		[60, 25.5],
		[60, 94.5],
		[30, 42.5],
		[90, 42.5],
		[30, 77.5],
		[90, 77.5],
	];
	for (const [i, [x, y]] of cells.entries()) {
		const hex = Array.from(
			{ length: 6 },
			(_, k): Point => [
				x + Math.cos((k / 6) * TAU) * 18,
				y + Math.sin((k / 6) * TAU) * 18,
			],
		);
		hoop.fill(hex, i % 3 ? 0.5 : -0.5, t, i % 2 ? 0.65 : 1);
	}
};

/** Poured sugar: a ribbon wound into a coil. */
const caramel: Draw = (hoop, t) => {
	const at = (k: number): Point => {
		const a = k * TAU * 2.6 - 0.6;
		const r = 6 + k * 42;
		return [60 + Math.cos(a) * r, 62 + Math.sin(a) * r * 0.94];
	};
	const n = 62;
	for (let i = 0; i < n; i++) {
		const [a, b] = [at(i / n), at((i + 1.25) / n)];
		hoop.stem([a, a, b, b], t, 6.2, 6.2);
	}
};

const cane: Draw = (hoop, t) => {
	for (const [x, lean, top] of [
		[42, -7, 20],
		[60, 0, 8],
		[79, 8, 26],
	]) {
		const joints = 4;
		for (let i = 0; i < joints; i++) {
			const y0 = top + ((112 - top) * i) / joints;
			const y1 = top + ((112 - top) * (i + 1)) / joints - 2.6;
			const shift = (y: number) => x + lean * (1 - (y - top) / 90) * 1.4;
			hoop.fill(
				[
					[shift(y0) - 6.5, y0],
					[shift(y0) + 6.5, y0],
					[shift(y1) + 6.5, y1],
					[shift(y1) - 6.5, y1],
				],
				0.25,
				t,
				i % 2 ? 0.7 : 1,
			);
		}
	}
	hoop.leaf([86, 44], -0.75, 40, 6, t, 0.3);
	hoop.leaf([36, 40], Math.PI + 0.75, 38, 6, t, -0.3);
	hoop.leaf([86, 74], -0.3, 32, 5.5, t, 0.3);
};

const maple: Draw = (hoop, t) => {
	twig(hoop, [60, 78], [64, 113], 3, t);
	for (const [a, l, w] of [
		[UP, 68, 13],
		[UP + 0.95, 56, 12],
		[UP - 0.95, 56, 12],
		[UP + 1.85, 38, 9],
		[UP - 1.85, 38, 9],
	]) {
		const base: Point = [60, 80];
		for (const side of [-1, 1])
			hoop.leaf(
				[base[0] + Math.cos(a) * l * 0.42, base[1] + Math.sin(a) * l * 0.42],
				a + side * 0.72,
				l * 0.42,
				w * 0.5,
				t,
				0,
			);
		hoop.leaf(base, a, l, w, t, 0);
	}
};

const anise: Draw = (hoop, t) => {
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * TAU + 0.2;
		const tip: Point = [60 + Math.cos(a) * 7, 60 + Math.sin(a) * 7];
		hoop.leaf(tip, a, 45, 10.5, t, 0);
		hoop.berry(
			[60 + Math.cos(a) * 27, 60 + Math.sin(a) * 27],
			4.6,
			a,
			[t[0], t[0], t[1]],
			false,
		);
	}
	hoop.knot([60, 60], 3.4, t);
};

const wheat: Draw = (hoop, t) => {
	const ear: Curve = [
		[52, 114],
		[56, 86],
		[60, 52],
		[66, 16],
	];
	hoop.stem(ear, t, 2.4, 1.8);
	for (let i = 0; i < 7; i++) {
		const at = along(ear, 0.36 + i * 0.09);
		for (const side of [-1, 1])
			hoop.leaf(at, UP + 0.12 + side * 0.62, 25, 6.8, t, side * -0.2);
	}
	hoop.leaf(along(ear, 0.95), UP + 0.12, 22, 6, t, 0);
	hoop.leaf([54, 100], -0.55, 42, 5, t, 0.3);
	hoop.leaf([53, 104], Math.PI + 0.6, 36, 5, t, -0.3);
};

/** An acorn on its leaf, for cedar, oak and tobacco. */
const wood: Draw = (hoop, t) => {
	hoop.leaf([68, 40], 0.15, 46, 13, t, 0.12);
	hoop.leaf([62, 38], Math.PI + 0.2, 48, 13, t, -0.12);
	const nut = round([
		[62, 112],
		[76, 100],
		[82, 80],
		[80, 66],
		[44, 66],
		[42, 80],
		[48, 100],
	]);
	hoop.fill(nut, 1.35, t, 0.85);
	hoop.fill(ellipse([62, 62], 24, 15, 0, Math.PI, TAU), 0.5, t);
	for (let i = 0; i < 5; i++)
		hoop.line([46 + i * 8, 60], [42 + i * 9 + 2, 52], 1.4, t[0]);
	twig(hoop, [62, 50], [68, 16], -3, t);
};

const herb: Draw = (hoop, t) => {
	const stalk: Curve = [
		[60, 114],
		[62, 88],
		[58, 60],
		[60, 34],
	];
	hoop.stem(stalk, t, 2.6, 1.8);
	for (const [at, size] of [
		[0.22, 43],
		[0.52, 40],
		[0.8, 31],
	])
		for (const side of [-1, 1])
			hoop.leaf(
				along(stalk, at),
				UP + side * 0.95,
				size,
				size * 0.27,
				t,
				side * 0.12,
			);
	hoop.leaf([60, 38], UP, 30, 7.5, t, 0);
};

/** A plain coffee branch, for a bean with no flavours written down. */
const branch: Draw = (hoop, t) =>
	hoop.branch(
		[
			[14, 100],
			[40, 78],
			[70, 62],
			[102, 26],
		],
		{ nodes: 3, leaf: 46, thread: t, taper: 0.75 },
	);

const DRAWINGS = {
	almond,
	anise,
	apple,
	apricot: stoneFruit(34, 35),
	blossom,
	blueberry,
	bramble,
	branch,
	cane,
	caramel,
	cherry,
	citrus,
	cocoa,
	fig,
	grape,
	hazelnut,
	herb,
	honeycomb,
	lychee,
	maple,
	peach: stoneFruit(43, 41),
	pear,
	pineapple,
	plum: stoneFruit(30, 41),
	strawberry,
	vanilla,
	wheat,
	wood,
};

export type Drawing = keyof typeof DRAWINGS;

/** Stored with a bean that chose its own, so never rename one. */
export const DRAWING_NAMES = Object.keys(DRAWINGS) as Drawing[];

/** The side of the square every drawing is made on. */
export const DRAWING_SIZE = 120;

const EMERALD: Thread = ["#0a5c45", "#0f9169", "#63d3aa"];

/** White thread, with the shadow it throws on this cloth. */
export const threadOn = (cloth: string): Thread => [
	mix(cloth, "#0d0618", 0.42),
	"#f1eef9",
	"#ffffff",
];

/** The page under it: `--paper-raised`, for either side of the journal. */
const PAGE = { light: "#faf8ff", dark: "#1f1a2c" };

/**
 * Thread dyed like the cloth, for a drawing sewn straight onto the page. Drawn
 * toward white at night, until its outline carries.
 */
export function dyedThread(cloth: string, side: keyof typeof PAGE): Thread {
	const dark = side === "dark";
	let dye = cloth;
	while (contrast(dye, PAGE[side]) < (dark ? 4 : 2.6))
		dye = mix(dye, dark ? "#ffffff" : "#241a3c", 0.06);
	return [
		mix(dye, dark ? "#0d0618" : "#241a3c", dark ? 0.5 : 0.34),
		dye,
		mix(dye, "#ffffff", dark ? 0.42 : 0.5),
	];
}

const sewn = new Map<string, Stroke[]>();

/** `loved` adds the one emerald bead. */
export function embroiderDrawing(
	drawing: Drawing,
	thread: Thread,
	loved = false,
): Stroke[] {
	const key = `${drawing} ${thread.join()} ${loved}`;
	const known = sewn.get(key);
	if (known) return known;
	const hoop = new Hoop(5);
	DRAWINGS[drawing](hoop, thread);
	if (loved) hoop.berry([106, 104], 6.5, 0.6, EMERALD, false);
	sewn.set(key, hoop.strokes);
	return hoop.strokes;
}
