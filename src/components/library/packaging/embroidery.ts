// Hand-placed plants with directional satin stitches. Coordinates use a 320 × 248 cloth.
type Point = [number, number];
type Thread = [string, string, string];
type Stem = [Point, Point, Point, Point];

const leaf: Thread = ["#283a2c", "#576547", "#8a9365"];
const silver: Thread = ["#34483f", "#698272", "#a5ae87"];
const violet: Thread = ["#59375a", "#945e91", "#c899bb"];
const blue: Thread = ["#485777", "#6c82a7", "#9caecf"];
const golden: Thread = ["#6e522b", "#a77c40", "#dcc182"];

function pen(
	ctx: CanvasRenderingContext2D,
	a: Point,
	b: Point,
	ink: string,
	width: number,
) {
	ctx.strokeStyle = ink;
	ctx.lineWidth = width;
	ctx.beginPath();
	ctx.moveTo(...a);
	ctx.lineTo(...b);
	ctx.stroke();
}

function stem(
	ctx: CanvasRenderingContext2D,
	[a, b, c, d]: Stem,
	thread: Thread = leaf,
) {
	// Short overlapping passes keep the stems visibly stitched at close range.
	let last = a;
	for (let i = 1; i <= 48; i++) {
		const t = i / 48;
		const u = 1 - t;
		const at = (axis: 0 | 1) =>
			u ** 3 * a[axis] +
			3 * u * u * t * b[axis] +
			3 * u * t * t * c[axis] +
			t ** 3 * d[axis];
		const next: Point = [at(0), at(1)];
		pen(
			ctx,
			[last[0] + 0.5, last[1] + 1],
			[next[0] + 0.5, next[1] + 1],
			thread[0],
			2.5 - t,
		);
		pen(ctx, last, next, thread[i % 3 === 0 ? 2 : 1], 1.7 - 0.8 * t);
		last = next;
	}
}

function satin(
	ctx: CanvasRenderingContext2D,
	[x, y]: Point,
	angle: number,
	length: number,
	width: number,
	thread: Thread,
) {
	ctx.save();
	ctx.translate(x, y);
	ctx.rotate(angle);
	const stitches = Math.ceil(length * 1.1);
	for (let i = 0; i < stitches; i++) {
		const t = (i + 0.5) / stitches;
		const spread =
			width * Math.pow(Math.sin(Math.PI * t), 0.8) * (1.13 - 0.3 * t);
		const curve = width * 0.35 * Math.sin(Math.PI * t);
		const base = t * length;
		const a: Point = [base - spread * 0.27, curve - spread];
		const b: Point = [base + spread * 0.23, curve + spread];
		pen(ctx, [a[0], a[1] + 0.9], [b[0], b[1] + 0.8], thread[0], 1.48);
		pen(ctx, a, b, thread[1 + Number(i % 4 === 0)], 0.96);
		pen(ctx, a, [base, curve], thread[2], i % 3 === 0 ? 0.67 : 0.3);
	}
	ctx.restore();
}

function blossom(
	ctx: CanvasRenderingContext2D,
	center: Point,
	diameter: number,
	thread: Thread,
	petals = 5,
	spin = 0,
) {
	for (let i = 0; i < petals; i++) {
		const angle = spin + (i * 2 * Math.PI) / petals;
		satin(
			ctx,
			center,
			angle,
			diameter * (0.89 + 0.12 * Math.cos(i * 4)),
			diameter * 0.27,
			thread,
		);
	}
	for (let i = 0; i < 7; i++) {
		const angle = i * 2.4;
		const x = center[0] + 2.8 * Math.cos(angle);
		const y = center[1] + 2.8 * Math.sin(angle);
		pen(ctx, [x, y], [x + 0.8, y + 0.9], golden[i % 3], 1.75);
	}
}

function lavender(ctx: CanvasRenderingContext2D, color: Thread) {
	for (const [x, y, lean, scale] of [
		[137, 222, -80, 0.73],
		[151, 228, -58, 0.9],
		[163, 230, 9, 1.07],
		[173, 222, 57, 0.91],
		[186, 207, 75, 0.66],
	]) {
		const tip: Point = [x + lean, y - scale * 166];
		stem(ctx, [
			[x, y],
			[x + lean * 0.16, y - 51],
			[tip[0] - lean * 0.16, tip[1] + 47],
			tip,
		]);
		for (let i = 0; i < 8; i++) {
			const t = i / 8;
			const root: Point = [tip[0] - lean * t * 0.43, tip[1] + t * 67 * scale];
			for (const side of [-1, 1]) {
				satin(
					ctx,
					root,
					-Math.PI / 2 + side * (0.62 + t * 0.4),
					(5 + t * 11) * scale,
					(1.8 + t * 2.5) * scale,
					color,
				);
			}
		}
		for (const [t, side] of [
			[0.27, 1],
			[0.45, -1],
		]) {
			satin(
				ctx,
				[x + lean * t * t, y - 166 * scale * t],
				-Math.PI / 2 + side * 0.85,
				28 * scale,
				3.3 * scale,
				silver,
			);
		}
	}
}

function garland(ctx: CanvasRenderingContext2D, color: Thread) {
	stem(
		ctx,
		[
			[38, 148],
			[125, 42],
			[223, 88],
			[280, 168],
		],
		silver,
	);
	const blooms: Array<[Point, Point, number]> = [
		[[58, 128], [60, 94], 9],
		[[85, 111], [80, 148], 13],
		[[104, 101], [122, 62], 17],
		[[133, 94], [155, 120], 12],
		[[174, 99], [183, 69], 10],
		[[204, 108], [212, 147], 16],
		[[230, 125], [251, 108], 9],
		[[255, 145], [248, 180], 10],
	];
	for (const [i, [root, tip, size]] of blooms.entries()) {
		stem(
			ctx,
			[root, [root[0] + 7, root[1]], [tip[0] - 11, tip[1] + 7], tip],
			silver,
		);
		satin(ctx, root, i % 2 ? -0.67 : 2.68, 23, 4.7, i % 3 ? leaf : silver);
		blossom(ctx, tip, size, i % 4 === 2 ? violet : color, 5 + (i % 2), i * 0.3);
	}
	for (const [x, y, a] of [
		[39, 148, 2.6],
		[48, 137, -2.25],
		[104, 106, 1.7],
		[171, 102, 1.16],
		[186, 106, -0.88],
		[226, 123, -1.27],
		[276, 162, 0.49],
	]) {
		satin(ctx, [x, y], a, 19, 3.1, leaf);
	}
}

export function drawEmbroidery(canvas: HTMLCanvasElement, sprig: boolean) {
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	ctx.setTransform(2, 0, 0, 2, 0, 0);
	ctx.lineCap = "round";
	if (sprig) lavender(ctx, violet);
	else garland(ctx, blue);
}
