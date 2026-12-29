/**
 * Whitework: white thread on white cloth, so a stitch only shows by its
 * shadow. Everything is drawn thread by thread, in the order a hand would
 * sew it, which lets a piece stitch itself in.
 */
export type Point = [number, number];
/** Shadow, body and highlight of one thread. */
export type Thread = [string, string, string];

/** One stroke: from, to, width, colour. */
export type Stroke = [number, number, number, number, number, string];

const TAU = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function seeded(seed: number) {
	let s = seed;
	return () => {
		s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
		return s / 4294967296;
	};
}

export type Curve = [Point, Point, Point, Point];

export function along([a, b, c, d]: Curve, t: number): Point {
	const u = 1 - t;
	const at = (i: 0 | 1) =>
		u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
	return [at(0), at(1)];
}

export function heading(curve: Curve, t: number) {
	const [x0, y0] = along(curve, Math.max(0, t - 0.01));
	const [x1, y1] = along(curve, Math.min(1, t + 0.01));
	return Math.atan2(y1 - y0, x1 - x0);
}

/** The dyed cherry: where it hangs, and which strokes are its own. */
export type Cherry = { at: Point; radius: number; from: number; to: number };

/** A piece of cloth in the hoop, collecting stitches. */
export class Hoop {
	readonly strokes: Stroke[] = [];
	/** What lives here, for the bird in components/emerald. */
	readonly flowers: Point[] = [];
	readonly perches: Point[] = [];
	cherry: Cherry | null = null;
	private random: () => number;

	constructor(seed = 7) {
		this.random = seeded(seed);
	}

	/** One laid thread: its shadow on the cloth, its body, its sheen. */
	private lay(
		a: Point,
		b: Point,
		thread: Thread,
		width: number,
		sheen: number,
	) {
		const [x0, y0] = a;
		const [x1, y1] = b;
		this.strokes.push(
			[x0 + 0.35, y0 + 0.7, x1 + 0.35, y1 + 0.7, width + 0.1, thread[0]],
			[x0, y0, x1, y1, width, thread[1]],
		);
		if (sheen > 0)
			this.strokes.push([
				mix(x0, x1, 0.18),
				mix(y0, y1, 0.18) - 0.15,
				mix(x0, x1, 0.18 + 0.6 * sheen),
				mix(y0, y1, 0.18 + 0.6 * sheen) - 0.15,
				width * 0.55,
				thread[2],
			]);
	}

	/** A twisted cord: short stitches that overlap along the line. */
	stem(curve: Curve, thread: Thread, from: number, to: number) {
		const [a, , , d] = curve;
		const n = Math.max(
			8,
			Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / 3.4),
		);
		for (let i = 0; i < n; i++) {
			const t = i / n;
			const w = mix(from, to, t);
			const [x, y] = along(curve, t);
			const angle = heading(curve, t);
			const twist = angle + 0.42;
			const reach = 2.7 + w * 0.5;
			this.lay(
				[x - Math.cos(twist) * reach, y - Math.sin(twist) * reach],
				[x + Math.cos(twist) * reach, y + Math.sin(twist) * reach],
				thread,
				w,
				0.9,
			);
		}
	}

	/** A leaf in two satin halves that meet at an open midrib. */
	leaf(
		[x, y]: Point,
		angle: number,
		length: number,
		width: number,
		thread: Thread,
		bend = 0.12,
	) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		const place = (u: number, v: number): Point => {
			const drop = v + bend * length * (u / length) ** 2;
			return [x + u * cos - drop * sin, y + u * sin + drop * cos];
		};
		const half = (t: number) =>
			width *
			Math.sin(Math.PI * Math.min(1, t) ** 0.82) ** 0.86 *
			(1 + 0.045 * Math.sin(t * 26));
		const n = Math.round(length / 1.42);
		for (const side of [-1, 1]) {
			// The half turned to the light catches more of it.
			const lit = Math.sin(angle + (side * Math.PI) / 2) < 0 ? 1 : 0.7;
			for (let i = 1; i < n; i++) {
				const t = i / n;
				const tip = Math.min(1, t + 0.13 * (1 - t * 0.5));
				const edge = half(t) * (0.965 + this.random() * 0.07);
				this.lay(
					place(t * length * 0.97, side * 0.75),
					place(tip * length, side * (0.75 + edge)),
					thread,
					1.12,
					lit * (0.75 + this.random() * 0.25),
				);
			}
		}
	}

	/** A padded round: parallel threads over a raised berry. */
	berry(
		[x, y]: Point,
		radius: number,
		angle: number,
		thread: Thread,
		crowned = true,
	) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		for (let o = -radius; o <= radius; o += 1.22) {
			const chord = Math.sqrt(Math.max(0, radius * radius - o * o));
			const cx = x - o * sin;
			const cy = y + o * cos;
			this.lay(
				[cx - chord * cos, cy - chord * sin],
				[cx + chord * cos, cy + chord * sin],
				thread,
				1.16,
				Math.max(0.12, 1 - Math.abs(o / radius + 0.32) * 1.05),
			);
		}
		if (!crowned) return;
		// The crown a coffee cherry keeps from its flower.
		const crown: Point = [x + radius * 0.52, y + radius * 0.5];
		for (let i = 0; i < 5; i++) {
			const a = (i * TAU) / 5;
			this.strokes.push([
				crown[0],
				crown[1],
				crown[0] + Math.cos(a) * radius * 0.24,
				crown[1] + Math.sin(a) * radius * 0.24,
				0.8,
				thread[0],
			]);
		}
	}

	/**
	 * Any closed shape in satin stitch: parallel threads at `angle`, edge to
	 * edge. `lit` dims the side turned away from the light.
	 */
	fill(outline: Point[], angle: number, thread: Thread, lit = 1) {
		const cos = Math.cos(angle);
		const sin = Math.sin(angle);
		const turned = outline.map(
			([x, y]): Point => [x * cos + y * sin, y * cos - x * sin],
		);
		const rows = turned.map(([, v]) => v);
		const last = Math.max(...rows);
		for (let v = Math.min(...rows) + 0.5; v < last; v += 1.3) {
			const cuts: number[] = [];
			for (const [i, [u0, v0]] of turned.entries()) {
				const [u1, v1] = turned[(i + 1) % turned.length];
				if (v0 <= v === v1 <= v) continue;
				cuts.push(u0 + ((v - v0) / (v1 - v0)) * (u1 - u0));
			}
			cuts.sort((a, b) => a - b);
			for (let i = 0; i + 1 < cuts.length; i += 2) {
				const from = cuts[i] - this.random() * 0.5;
				const to = cuts[i + 1] + this.random() * 0.5;
				this.lay(
					[from * cos - v * sin, from * sin + v * cos],
					[to * cos - v * sin, to * sin + v * cos],
					thread,
					1.12,
					lit * (0.7 + this.random() * 0.3),
				);
			}
		}
	}

	/** A single line of thread, for seams and seeds laid over a filled shape. */
	line(a: Point, b: Point, width: number, colour: string) {
		this.strokes.push([a[0], a[1], b[0], b[1], width, colour]);
	}

	/** A French knot: two small turns of thread. */
	knot([x, y]: Point, radius: number, thread: Thread) {
		for (let i = 0; i < 7; i++) {
			const a = i * 1.9;
			const b = a + 1.75;
			this.lay(
				[x + Math.cos(a) * radius, y + Math.sin(a) * radius],
				[x + Math.cos(b) * radius, y + Math.sin(b) * radius],
				thread,
				radius * 0.72,
				0.7,
			);
		}
	}

	/** A coffee flower: narrow satin petals around a few knots. */
	flower(at: Point, radius: number, thread: Thread, petals = 6, spin = 0) {
		for (let i = 0; i < petals; i++) {
			const a = spin + (i / petals) * TAU;
			this.leaf(
				[at[0] + Math.cos(a) * 2.4, at[1] + Math.sin(a) * 2.4],
				a,
				radius,
				radius * 0.22,
				thread,
				0.05,
			);
		}
		for (let i = 0; i < 4; i++) {
			const a = i * 1.7;
			this.knot(
				[at[0] + Math.cos(a) * 2.6, at[1] + Math.sin(a) * 2.6],
				1.2,
				thread,
			);
		}
	}

	/** A lavender stalk: a stem, then florets in pairs up to the tip. */
	lavender(curve: Curve, scale: number, thread: Thread, green = thread) {
		this.perches.push(along(curve, 1));
		this.stem(curve, green, 1.5 * scale, 1 * scale);
		for (const [t, side] of [
			[0.24, 1],
			[0.36, -1],
		] as const)
			this.leaf(
				along(curve, t),
				heading(curve, t) + side * 0.5,
				34 * scale,
				3.4 * scale,
				green,
				side * -0.1,
			);
		const whorls = 9;
		for (let i = 0; i < whorls; i++) {
			const t = 0.58 + (i / whorls) * 0.4;
			const at = along(curve, t);
			const angle = heading(curve, t);
			const size = (1 - Math.abs(i / whorls - 0.32) * 0.75) * scale;
			for (const side of [-1, 1])
				this.leaf(
					at,
					angle + side * (0.78 - i * 0.035),
					13 * size,
					3.3 * size,
					thread,
					side * -0.12,
				);
			this.leaf(at, angle, 10 * size, 2.6 * size, thread, 0);
		}
		this.leaf(
			along(curve, 0.97),
			heading(curve, 1),
			11 * scale,
			2.8 * scale,
			thread,
			0,
		);
	}

	/**
	 * A coffee branch: opposite leaves at each node, with cherries or a flower
	 * gathered where they meet. `accent` dyes one single cherry.
	 */
	branch(
		curve: Curve,
		{
			nodes,
			leaf,
			thread,
			green = thread,
			accent,
			accentAt = 2,
			taper = 0.55,
		}: {
			nodes: number;
			leaf: number;
			thread: Thread;
			/** Stem and leaves, when they are not the same thread. */
			green?: Thread;
			accent?: Thread;
			/** Node whose cluster holds the dyed cherry. */
			accentAt?: number;
			/** Leaf size at the tip, relative to the base. */
			taper?: number;
		},
	) {
		const k = leaf / 90;
		let dyed: Parameters<Hoop["berry"]> | undefined;
		this.stem(curve, green, 3.1 * k, 1.5 * k);
		for (let i = 0; i < nodes; i++) {
			const t = (i + 0.55) / nodes;
			const at = along(curve, t);
			const angle = heading(curve, t);
			const size = leaf * mix(1, taper, t) * (0.93 + this.random() * 0.14);
			// Between two nodes, where the stem lies flat enough to stand on.
			const seat = Math.min(1, t + 0.5 / nodes);
			if (i && Math.abs(Math.cos(heading(curve, seat))) > 0.8)
				this.perches.push(along(curve, seat));
			for (const side of [-1, 1]) {
				const spread = side * mix(1.12, 0.62, t) + (this.random() - 0.5) * 0.2;
				this.leaf(
					at,
					angle + spread,
					size * (side === 1 ? 1 : 0.9),
					size * 0.2,
					green,
					side * -0.13,
				);
			}
			if (i % 3 === 1) {
				this.flower(at, size * 0.24, thread, 6, i);
				this.flowers.push(at);
				continue;
			}
			const r = 7.4 * k * mix(1, 0.8, t);
			const cluster: Point[] = [
				[-0.2, -1.15],
				[1.25, 0.35],
				[-1.25, 0.55],
				[0.15, 1.35],
			];
			for (const [j, [dx, dy]] of cluster.slice(0, i % 2 ? 3 : 4).entries()) {
				const spot: Point = [at[0] + dx * r, at[1] + dy * r];
				const turn = angle + 0.7 + j * 0.5;
				// The dyed cherry is sewn last, on top of everything.
				if (accent && i === accentAt && j === 1)
					dyed = [spot, r * 1.12, turn, accent];
				else this.berry(spot, r * (0.92 + this.random() * 0.14), turn, thread);
			}
		}
		this.leaf(
			along(curve, 0.985),
			heading(curve, 1),
			leaf * taper,
			leaf * taper * 0.19,
			green,
			0.08,
		);
		if (!dyed) return;
		const from = this.strokes.length;
		this.berry(...dyed);
		const [at, radius] = dyed;
		this.cherry = { at, radius, from, to: this.strokes.length };
	}
}

/** Sews strokes `from`..`to` onto a canvas. */
export function sew(
	ctx: CanvasRenderingContext2D,
	strokes: Stroke[],
	from: number,
	to: number,
) {
	ctx.lineCap = "round";
	for (let i = from; i < Math.min(to, strokes.length); i++) {
		const [x0, y0, x1, y1, width, colour] = strokes[i];
		ctx.strokeStyle = colour;
		ctx.lineWidth = width;
		ctx.beginPath();
		ctx.moveTo(x0, y0);
		ctx.lineTo(x1, y1);
		ctx.stroke();
	}
}
