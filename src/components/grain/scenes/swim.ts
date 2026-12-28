/**
 * Swimming, as geometry. A body never steers: its head runs along a closed
 * curve at constant speed and every other vertebra follows the same curve,
 * so the whole animal bends through a turn. A wave then travels from the
 * shoulders to the tail on top of that, growing as it goes.
 *
 * All of it is a pure function of distance swum, so any moment can be redrawn.
 */

import { resample, tangents } from "./math";

export type Point = [number, number];

export type Loop = {
	xs: Float32Array;
	ys: Float32Array;
	step: number;
	length: number;
};

const SAMPLE_STEP = 3;

function catmull(a: number, b: number, c: number, d: number, u: number) {
	return (
		0.5 *
		(2 * b +
			(c - a) * u +
			(2 * a - 5 * b + 4 * c - d) * u * u +
			(3 * b - a - 3 * c + d) * u * u * u)
	);
}

/** A closed smooth curve through `points`, resampled to even spacing. */
export function buildLoop(points: Point[]): Loop {
	const dense: Point[] = [];
	const n = points.length;
	for (let i = 0; i < n; i++) {
		const [ax, ay] = points[(i + n - 1) % n];
		const [bx, by] = points[i];
		const [cx, cy] = points[(i + 1) % n];
		const [dx, dy] = points[(i + 2) % n];
		for (let k = 0; k < 120; k++) {
			const u = k / 120;
			dense.push([catmull(ax, bx, cx, dx, u), catmull(ay, by, cy, dy, u)]);
		}
	}
	const { x, y, step, length } = resample(
		dense,
		(along) => Math.max(8, Math.floor(along / SAMPLE_STEP)),
		true,
	);
	return { xs: x, ys: y, step, length };
}

function pointOn(loop: Loop, distance: number): Point {
	const n = loop.xs.length;
	const at = ((distance % loop.length) + loop.length) % loop.length;
	const f = at / loop.step;
	const i = Math.floor(f) % n;
	const j = (i + 1) % n;
	const u = f - Math.floor(f);
	return [
		loop.xs[i] + (loop.xs[j] - loop.xs[i]) * u,
		loop.ys[i] + (loop.ys[j] - loop.ys[i]) * u,
	];
}

export type Spine = {
	x: Float32Array;
	y: Float32Array;
	/** Unit normal at each vertebra. */
	nx: Float32Array;
	ny: Float32Array;
};

export type Stroke = {
	/** Metres of wave per body length, roughly: more means a wrigglier animal. */
	waves: number;
	/** Sideways reach at the tail, in pixels. */
	reach: number;
	/** Tail beats per second. */
	beat: number;
	/** How much of the front of the body stays out of the wave, 0..1. */
	stiff?: number;
};

/** Vertebrae from nose (0) to tail (`count - 1`), `length` pixels apart in total. */
export function spineOn(
	loop: Loop,
	head: number,
	length: number,
	count: number,
	stroke: Stroke,
	t: number,
): Spine {
	const x = new Float32Array(count);
	const y = new Float32Array(count);
	const stiff = stroke.stiff ?? 0.2;
	for (let i = 0; i < count; i++) {
		const q = i / (count - 1);
		const [px, py] = pointOn(loop, head - q * length);
		const [ax, ay] = pointOn(loop, head - q * length + 4);
		const [bx, by] = pointOn(loop, head - q * length - 4);
		const dx = ax - bx;
		const dy = ay - by;
		const d = Math.hypot(dx, dy) || 1;
		const ox = -dy / d;
		const oy = dx / d;
		const grow = Math.max(0, (q - stiff) / (1 - stiff));
		const side =
			stroke.reach *
			grow *
			grow *
			Math.sin(Math.PI * 2 * (stroke.waves * q - stroke.beat * t));
		x[i] = px + ox * side;
		y[i] = py + oy * side;
	}
	const { tx, ty } = tangents(x, y);
	// The head is index 0, so "ahead" runs down the indices.
	return { x, y, nx: ty, ny: tx.map((v) => -v) };
}
