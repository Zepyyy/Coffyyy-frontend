export type Ctx = CanvasRenderingContext2D;
export type Rgb = [number, number, number];

export const TAU = Math.PI * 2;
export const mod = (x: number, n: number) => ((x % n) + n) % n;
export const clamp = (v: number, lo: number, hi: number) =>
	v < lo ? lo : v > hi ? hi : v;
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const ease = (x: number) => x * x * (3 - 2 * x);
export const smooth = (a: number, b: number, v: number) =>
	ease(clamp((v - a) / (b - a), 0, 1));
export const tint = (c: Rgb, a: number) =>
	`rgb(${c[0]} ${c[1]} ${c[2]} / ${a})`;

/** Steady pseudo-random 0..1 for a whole number. */
export function hash(n: number) {
	let h = Math.imul(n | 0, 2654435761);
	h = Math.imul(h ^ (h >>> 13), 1274126177);
	return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The same for any number. */
export function sineHash(n: number) {
	const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
	return v - Math.floor(v);
}

/**
 * Evenly spaced points along a dense line, so an index means distance.
 * `closed` joins the last point back to the first.
 */
export function resample(
	dense: [number, number][],
	count: number | ((length: number) => number),
	closed = false,
) {
	const runs = [0];
	const ends = closed ? [...dense, dense[0]] : dense;
	for (let i = 1; i < ends.length; i++)
		runs.push(
			runs[i - 1] +
				Math.hypot(ends[i][0] - ends[i - 1][0], ends[i][1] - ends[i - 1][1]),
		);
	const length = runs[runs.length - 1];
	const n = typeof count === "number" ? count : count(length);
	const step = length / (closed ? n : n - 1);
	const x = new Float32Array(n);
	const y = new Float32Array(n);
	for (let i = 0, j = 0; i < n; i++) {
		while (j < runs.length - 2 && runs[j + 1] < i * step) j++;
		const u = (i * step - runs[j]) / Math.max(1e-6, runs[j + 1] - runs[j]);
		x[i] = lerp(ends[j][0], ends[j + 1][0], u);
		y[i] = lerp(ends[j][1], ends[j + 1][1], u);
	}
	return { x, y, step, length };
}

/** Unit tangents along a line, from each point's neighbours. */
export function tangents(x: Float32Array, y: Float32Array) {
	const tx = new Float32Array(x.length);
	const ty = new Float32Array(x.length);
	for (let i = 0; i < x.length; i++) {
		const a = Math.max(0, i - 1);
		const b = Math.min(x.length - 1, i + 1);
		const d = Math.hypot(x[b] - x[a], y[b] - y[a]) || 1;
		tx[i] = (x[b] - x[a]) / d;
		ty[i] = (y[b] - y[a]) / d;
	}
	return { tx, ty };
}
