import {
	type Point,
	type Stroke,
	seeded,
	sew,
} from "@/components/ornament/stitches";
import type { Side } from "@/looks/looks";

/**
 * An emerald: the hummingbird, sewn in satin stitch from the one emerald
 * thread. Drawn facing right around its shoulder, about 110 units from bill to
 * tail. Head and body are sewn once and kept; wings and tail move, so they are
 * sewn afresh every frame.
 */
type Rgb = [number, number, number];

const rgb = (hex: string): Rgb => [
	Number.parseInt(hex.slice(1, 3), 16),
	Number.parseInt(hex.slice(3, 5), 16),
	Number.parseInt(hex.slice(5, 7), 16),
];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));

/** A colour from a run of them, 0 to 1. */
function ramp(stops: Rgb[], t: number, alpha = 1) {
	const at = clamp(t) * (stops.length - 1);
	const i = Math.min(stops.length - 2, Math.floor(at));
	const [r, g, b] = stops[i].map((v, k) =>
		Math.round(mix(v, stops[i + 1][k], at - i)),
	);
	return `rgb(${r} ${g} ${b} / ${alpha})`;
}

const GREEN = ["#04372d", "#0a5c45", "#0f9169", "#3fbf93", "#a5efd0"].map(rgb);
const THROAT = ["#3a1c66", "#6a3fae", "#9b78dc", "#e2d2ff"].map(rgb);
const BREAST = ["#8d86ab", "#cfcbe0", "#f5f3fb", "#ffffff"].map(rgb);
const WING: Record<Side, Rgb[]> = {
	light: ["#2a2344", "#4d4470", "#8a80b4"].map(rgb),
	dark: ["#5c5287", "#a79fce", "#eeeafc"].map(rgb),
};
const BILL: Record<Side, string> = { light: "#1d1730", dark: "#a79fce" };

/** Edges of the body from rump (0) to neck (1): above and below the axis. */
const BODY = { from: -30, to: 17 };
const back = (t: number) => -mix(2.6, 9.4, Math.sin(clamp(t) * 1.75) ** 0.9);
const belly = (t: number) =>
	mix(2.4, 11.6, Math.sin(clamp(t * 0.93) * Math.PI * 0.72) ** 1.25);

function feather(
	out: Stroke[],
	a: Point,
	b: Point,
	width: number,
	stops: Rgb[],
	tone: number,
) {
	out.push(
		[
			a[0] + 0.2,
			a[1] + 0.55,
			b[0] + 0.2,
			b[1] + 0.55,
			width,
			ramp(stops, tone - 0.3),
		],
		[a[0], a[1], b[0], b[1], width, ramp(stops, tone)],
		[
			mix(a[0], b[0], 0.15),
			mix(a[1], b[1], 0.15) - 0.12,
			mix(a[0], b[0], 0.62),
			mix(a[1], b[1], 0.62) - 0.12,
			width * 0.42,
			ramp(stops, tone + 0.24),
		],
	);
}

function sewBody() {
	const out: Stroke[] = [];
	const random = seeded(23);
	// Rows from the rump forward, so each lies over the one behind it.
	for (let x = BODY.from; x <= BODY.to; x += 1.55) {
		const t = (x - BODY.from) / (BODY.to - BODY.from);
		const top = back(t);
		const low = belly(t);
		for (let y = top; y <= low; y += 1.12) {
			const v = (y - top) / (low - top);
			const jx = x + (random() - 0.5) * 1.5;
			// Feathers lie back along the body and close in with it.
			const lean = mix(-0.02, 0.05, v) + (v - 0.45) * -0.5 * (1 - t);
			const long = 5.2 + random() * 1.8;
			const edge = 0.6 + 0.09 * random();
			const shade = 0.62 - Math.abs(v - 0.26) * 0.95 + random() * 0.14;
			const white = smooth((v - edge) / 0.16) * smooth((t - 0.16) / 0.25);
			feather(
				out,
				[jx, y],
				[jx - long, y + lean * long],
				1.05,
				random() < white ? BREAST : GREEN,
				random() < white ? 0.8 - (v - 0.62) * 0.9 : shade,
			);
		}
	}
	return out;
}

/** The head, around its own neck joint. */
const NECK: Point = [16, -3.4];
function sewHead(side: Side) {
	const out: Stroke[] = [];
	const random = seeded(5);
	const R = 9.4;
	for (let x = -9; x <= 15.4; x += 1.4) {
		// A round skull that draws out towards the bill.
		const u = clamp((x - 6) / 10);
		const r =
			x < 6
				? Math.sqrt(Math.max(0, R * R - (x - 3) ** 2 * 0.62))
				: mix(8.9, 1.9, u ** 0.86);
		const top = -r - mix(0, -0.3, u) - 0.9;
		const low = r * mix(1.12, 0.62, u) - 0.9;
		for (let y = top; y <= low; y += 1.06) {
			const v = (y - top) / (low - top || 1);
			const jx = x + (random() - 0.5) * 1.2;
			const long = 3.9 + random() * 1.3;
			const throat = v > 0.6 + 0.05 * random() && x > -7;
			const down = (v - 0.4) * mix(0.75, 0.2, u);
			feather(
				out,
				[jx, y],
				[jx - long, y + down * long * 0.55],
				1.02,
				throat ? THROAT : GREEN,
				throat
					? 0.36 + (1 - Math.abs(v - 0.8) * 3.2) * 0.4 + random() * 0.22
					: 0.66 - Math.abs(v - 0.22) * 0.95 + random() * 0.14,
			);
		}
	}
	// Bill: two fine threads that meet at the tip.
	for (const [y0, w] of [
		[0.55, 1.5],
		[-0.5, 1.35],
	]) {
		let at: Point = [14, y0 - 1.6];
		for (let i = 1; i <= 14; i++) {
			const t = i / 14;
			const to: Point = [mix(14, 41, t), y0 * (1 - t) - 1.6 + t * t * 2.7];
			out.push([at[0], at[1], to[0], to[1], w * mix(1, 0.42, t), BILL[side]]);
			at = to;
		}
	}
	// The eye, and the small white fleck emeralds have behind it.
	const eye: Point = [7.4, -3.3];
	out.push(
		[eye[0] - 3.4, eye[1] - 0.2, eye[0] - 4.7, eye[1] + 0.5, 1.5, "#ffffff"],
		[eye[0], eye[1], eye[0] + 0.01, eye[1], 4.3, "#0b3b30"],
		[eye[0], eye[1], eye[0] + 0.01, eye[1], 3.5, "#120d20"],
		[
			eye[0] + 0.55,
			eye[1] - 0.65,
			eye[0] + 0.56,
			eye[1] - 0.65,
			1.05,
			"#ffffff",
		],
	);
	return out;
}

const BILL_END: Point = [41, 1.1];

type Part = { strokes: Stroke[]; image: HTMLCanvasElement | null };
const PAD = 70;

export type Pose = {
	x: number;
	y: number;
	/** Pixels per unit. */
	scale: number;
	/** 1 faces right, -1 left; between them it is turning. */
	facing: number;
	/** Nose up, in radians. */
	pitch: number;
	/** The head against the body, in radians, and which way it looks. */
	nod: number;
	look: number;
	/** Wing stroke: 0 back and up, 1 forward and down. Null when folded. */
	beat: [from: number, to: number] | null;
	/** Tail, 0 closed to 1 fanned. */
	fan: number;
	/** How much of it has been sewn, 0 to 1. */
	sewn: number;
};

const turn = ([x, y]: Point, a: number): Point => [
	x * Math.cos(a) - y * Math.sin(a),
	x * Math.sin(a) + y * Math.cos(a),
];

/** Where the tip of the bill is, in the same pixels as the pose. */
export function billTip(pose: Pose): Point {
	const [hx, hy] = turn([BILL_END[0] * pose.look, BILL_END[1]], -pose.nod);
	const [x, y] = turn([NECK[0] + hx, NECK[1] + hy], -pose.pitch);
	return [pose.x + x * pose.scale * pose.facing, pose.y + y * pose.scale];
}

/** Where its feet hold on. */
const FEET: Point = [-3, 11.5];
export function footing(pose: Pose): Point {
	const [x, y] = turn(FEET, -pose.pitch);
	return [pose.x + x * pose.scale * pose.facing, pose.y + y * pose.scale];
}

export class Bird {
	readonly side: Side;
	private body: Part;
	private head: Part;
	private density = 0;

	constructor(side: Side) {
		this.side = side;
		this.body = { strokes: sewBody(), image: null };
		this.head = { strokes: sewHead(side), image: null };
	}

	private part(
		ctx: CanvasRenderingContext2D,
		part: Part,
		density: number,
		sewn: number,
	) {
		if (sewn < 1) {
			sew(ctx, part.strokes, 0, Math.ceil(part.strokes.length * sewn));
			return;
		}
		if (!part.image) {
			const size = Math.ceil(PAD * 2 * density);
			part.image = document.createElement("canvas");
			part.image.width = part.image.height = size;
			const own = part.image.getContext("2d");
			if (!own) return;
			own.setTransform(density, 0, 0, density, size / 2, size / 2);
			sew(own, part.strokes, 0, part.strokes.length);
		}
		ctx.drawImage(part.image, -PAD, -PAD, PAD * 2, PAD * 2);
	}

	/** `ctx` is in css pixels at `ratio` device pixels each. */
	draw(ctx: CanvasRenderingContext2D, pose: Pose, ratio: number) {
		const density = Math.ceil(pose.scale * ratio * 2) / 2;
		if (density !== this.density) {
			this.density = density;
			this.body.image = this.head.image = null;
		}
		const { sewn } = pose;
		ctx.save();
		ctx.translate(pose.x, pose.y);
		ctx.scale(pose.scale * pose.facing, pose.scale);
		ctx.rotate(-pose.pitch);
		ctx.lineCap = "round";
		if (pose.beat && sewn > 0.8)
			this.wing(ctx, pose.beat, true, (sewn - 0.8) * 5);
		this.tail(ctx, pose.fan, clamp(sewn * 5));
		if (sewn > 0.15)
			this.part(ctx, this.body, density, clamp((sewn - 0.15) / 0.4));
		if (!pose.beat) {
			ctx.strokeStyle = BILL[this.side];
			ctx.lineWidth = 1.1;
			ctx.beginPath();
			for (const step of [-2.2, 1.6]) {
				ctx.moveTo(FEET[0] + step * 0.4 + 2, FEET[1] - 4);
				ctx.lineTo(FEET[0] + step, FEET[1] + 0.6);
			}
			ctx.stroke();
			this.folded(ctx);
		}
		if (sewn > 0.5) {
			ctx.save();
			ctx.translate(...NECK);
			ctx.rotate(-pose.nod);
			ctx.scale(pose.look, 1);
			this.part(ctx, this.head, density, clamp((sewn - 0.5) / 0.35));
			ctx.restore();
		}
		if (pose.beat && sewn > 0.8)
			this.wing(ctx, pose.beat, false, (sewn - 0.8) * 5);
		ctx.restore();
	}

	private tail(ctx: CanvasRenderingContext2D, fan: number, sewn: number) {
		const n = 9;
		for (let i = 0; i < n * sewn; i++) {
			// Outer feathers first and longest, the middle pair on top.
			const k = i % 2 ? 1 - (i - 1) / n : -1 + i / n;
			const a = Math.PI - k * mix(0.07, 0.42, fan);
			const long = 23 + Math.abs(k) * 6;
			const x0 = -25;
			const y0 = 0.4 - k * 1.7;
			const x1 = x0 + Math.cos(a) * long;
			const y1 = y0 + Math.sin(a) * long;
			for (const [w, tone, shift] of [
				[3.4, 0.05, 0.5],
				[2.7, 0.34 + (1 - Math.abs(k)) * 0.16, 0],
				[0.6, 0.78, -0.35],
			]) {
				ctx.strokeStyle = ramp(GREEN, tone);
				ctx.lineWidth = w;
				ctx.beginPath();
				ctx.moveTo(x0, y0 + shift);
				ctx.quadraticCurveTo(
					mix(x0, x1, 0.55),
					mix(y0, y1, 0.42) + shift,
					w < 1 ? mix(x0, x1, 0.8) : x1,
					(w < 1 ? mix(y0, y1, 0.8) : y1) + shift,
				);
				ctx.stroke();
			}
		}
	}

	/** One wing over the stretch of its stroke this frame covers. */
	private wing(
		ctx: CanvasRenderingContext2D,
		[from, to]: [number, number],
		far: boolean,
		sewn: number,
	) {
		const stops = WING[this.side];
		const ghosts = Math.max(1, Math.min(5, Math.ceil(Math.abs(to - from) * 7)));
		for (let g = 0; g < ghosts; g++) {
			const beat = mix(from, to, ghosts === 1 ? 1 : g / (ghosts - 1));
			// Up behind the back, down past the breast; short as it comes at you.
			const angle = mix(-2.2, 0.95, beat) + (far ? 0.3 : 0);
			const reach = mix(1, 0.8, Math.sin(beat * Math.PI)) * (far ? 0.9 : 1);
			const twist = mix(1, -1, smooth(beat));
			const alpha = ((far ? 0.42 : 0.62) / ghosts ** 0.72) * clamp(sewn);
			ctx.save();
			ctx.translate(far ? 7 : 4, far ? -5.4 : -3.6);
			ctx.rotate(angle);
			ctx.scale(reach, twist);
			// The blade itself, thin enough to see through.
			ctx.fillStyle = ramp(stops, 0.55, alpha * 0.6);
			ctx.beginPath();
			ctx.moveTo(0, -1.4);
			ctx.quadraticCurveTo(34, -5, 62, 3);
			ctx.quadraticCurveTo(44, 13, 22, 14.5);
			ctx.quadraticCurveTo(8, 14, 1, 6);
			ctx.fill();
			const n = 13;
			for (let i = 0; i < n; i++) {
				const t = i / (n - 1);
				// Long outer feathers sweep into a scythe, short ones fill the root.
				const x0 = mix(15, 1, t);
				const long = mix(47, 9, t ** 0.72);
				const drop = mix(3, 13.5, Math.sin(t * Math.PI * 0.62));
				const x1 = x0 + long * mix(1, 0.62, t);
				ctx.strokeStyle = ramp(stops, 0.16 + t * 0.5, alpha);
				ctx.lineWidth = mix(2.3, 3.1, t);
				ctx.beginPath();
				ctx.moveTo(x0, mix(-0.4, 0.6, t));
				ctx.quadraticCurveTo(mix(x0, x1, 0.6), mix(-2.6, 1.5, t), x1, drop);
				ctx.stroke();
				ctx.strokeStyle = ramp(stops, 1, alpha * 0.75);
				ctx.lineWidth = 0.5;
				ctx.stroke();
			}
			// The arm, in the body's own green.
			for (let i = 0; i < 7; i++) {
				const t = i / 6;
				ctx.strokeStyle = ramp(
					GREEN,
					0.72 - t * 0.35,
					Math.min(1, alpha * 1.6),
				);
				ctx.lineWidth = 1.5;
				ctx.beginPath();
				ctx.moveTo(-1, t * 3.6 - 0.6);
				ctx.lineTo(mix(17, 8, t), t * 5 - 1);
				ctx.stroke();
			}
			ctx.restore();
		}
	}

	/** The near wing at rest: long blades crossed over the rump. */
	private folded(ctx: CanvasRenderingContext2D) {
		const n = 9;
		for (let i = 0; i < n; i++) {
			const t = i / (n - 1);
			const y0 = mix(3.6, -4.2, t);
			const x1 = mix(-22, -43, t ** 0.8);
			const y1 = mix(5.4, 1.4, t);
			for (const [w, tone, shift] of [
				[2.5, 0, 0.45],
				[1.9, 0.25 + t * 0.3, 0],
				[0.5, 0.95, -0.3],
			]) {
				ctx.strokeStyle = ramp(WING.light, tone);
				ctx.lineWidth = w;
				ctx.beginPath();
				ctx.moveTo(mix(1, 7, t), y0 + shift);
				ctx.quadraticCurveTo(-14, mix(6.6, -4.6, t) + shift, x1, y1 + shift);
				ctx.stroke();
			}
		}
		const random = seeded(9);
		for (let x = -9; x <= 9; x += 1.7)
			for (let y = -5.6; y <= 3.6; y += 1.15) {
				if ((x / 10) ** 2 + ((y + 1) / 5.4) ** 2 > 1) continue;
				const tone = 0.62 - Math.abs(y + 2.6) * 0.06 + random() * 0.16;
				ctx.strokeStyle = ramp(GREEN, tone);
				ctx.lineWidth = 1.05;
				ctx.beginPath();
				ctx.moveTo(x, y);
				ctx.lineTo(x - 4.6, y + 0.5);
				ctx.stroke();
			}
	}
}
