import type { Scene } from "../engine";

type Point = [number, number];
type Curve = [Point, Point, Point, Point];
type Greens = [shadow: string, body: string, turn: string, midrib: string];

const TAU = 2 * Math.PI;

function pointOn([a, b, c, d]: Curve, t: number): Point {
	const u = 1 - t;
	return [
		u ** 3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t ** 3 * d[0],
		u ** 3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t ** 3 * d[1],
	];
}

function ease(start: number, end: number, value: number) {
	const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
	return t * t * (3 - 2 * t);
}

export const coffeeBranch: Scene = ({ dither: g }, { W, H, t, dark }) => {
	const unit = Math.min(W / (W < 220 ? 272 : 355), H / 218);
	const greens: Greens = dark
		? ["#38534a", "#54816b", "#9dae72", "#d0ce92"]
		: ["#234738", "#517458", "#9ca85e", "#b2bb73"];
	const bark = dark ? "#a98664" : "#745b45";
	const pollen = dark ? "#dfb76f" : "#a47132";
	const light = dark ? "#fff5dc" : "#fff5d9";
	const shade = dark ? "#a39199" : "#807077";
	const ink = dark ? "#d8cbbc" : "#ae9a90";

	// Slow drift around a fixed pose. The right-hand end stays rooted.
	const air = Math.sin(t * 0.29) * 0.7 + Math.sin(t * 0.16 + 0.4) * 0.3;
	const flex = unit * air * 2.2;
	const lift = unit * Math.sin(t * 0.25 + 0.6) * 0.95;
	const spine: Curve = [
		[W * 1.03, H * 0.91],
		[W * 0.82, H * 0.82],
		[W * 0.61 + flex * 0.43, H * 0.36 + lift * 0.52],
		[W * 0.17 + flex, H * 0.19 + lift],
	];

	g.lineCap = "round";
	g.lineJoin = "round";

	function stem([a, b, c, d]: Curve, weight: number, color: string) {
		g.strokeStyle = color;
		g.lineWidth = Math.max(0.8, weight * unit);
		g.beginPath();
		g.moveTo(...a);
		g.bezierCurveTo(...b, ...c, ...d);
		g.stroke();
	}

	function leaf(at: Point, angle: number, length: number, seed: number) {
		const torsion = air * 0.017 + 0.013 * Math.sin(t * 0.33 + seed);
		const reach = length * unit;
		const width = reach * (0.26 + torsion * 0.06);
		const turn = reach * (0.11 + torsion * 0.23);

		g.save();
		g.translate(...at);
		g.rotate(angle + torsion);
		g.strokeStyle = greens[2];
		g.lineWidth = Math.max(0.75, unit * 1.1);
		g.beginPath();
		g.moveTo(0, 0);
		g.quadraticCurveTo(reach * 0.14, -width * 0.09, reach * 0.23, 0);
		g.stroke();
		g.translate(reach * 0.16, 0);

		const p = new Path2D();
		p.moveTo(0, 0);
		p.bezierCurveTo(
			reach * 0.12,
			-width * 0.51,
			reach * 0.29,
			-width,
			reach * 0.48,
			-width * 0.79,
		);
		p.bezierCurveTo(
			reach * 0.65,
			-width * 0.81,
			reach * 0.89,
			-width * 0.32,
			reach,
			turn,
		);
		p.bezierCurveTo(
			reach * 0.82,
			turn - width * 0.05,
			reach * 0.77,
			width * 0.83,
			reach * 0.54,
			width * 0.93,
		);
		p.bezierCurveTo(
			reach * 0.28,
			width * 0.84,
			reach * 0.13,
			width * 0.51,
			0,
			0,
		);
		const fill = g.createLinearGradient(0, -width, 0, width);
		fill.addColorStop(0, greens[0]);
		fill.addColorStop(0.29, greens[1]);
		fill.addColorStop(0.46 + torsion * 0.11, greens[2]);
		fill.addColorStop(0.53 + torsion * 0.11, greens[1]);
		fill.addColorStop(1, greens[0]);
		g.fillStyle = fill;
		g.fill(p);
		g.clip(p);

		g.strokeStyle = greens[3];
		g.globalAlpha = 0.66;
		g.lineWidth = Math.max(0.5, unit * 0.93);
		g.beginPath();
		g.moveTo(0, 0);
		g.quadraticCurveTo(reach * 0.6, turn * 0.18, reach, turn);
		g.stroke();
		g.globalAlpha = 0.43;
		for (let i = 1; i < 8; i++) {
			const f = i / 9;
			const x = reach * f;
			const y = turn * f * f;
			const cross = width * Math.sin(Math.PI * f) * 0.66;
			g.beginPath();
			g.moveTo(x + reach * 0.15, y - cross);
			g.quadraticCurveTo(x + reach * 0.09, y - cross * 0.5, x, y);
			g.quadraticCurveTo(
				x + reach * 0.08,
				y + cross * 0.43,
				x + reach * 0.15,
				y + cross,
			);
			g.stroke();
		}
		g.restore();
	}

	function flower(center: Point, r: number, angle: number, open: number) {
		g.save();
		g.translate(...center);
		g.rotate(angle);
		g.scale(1, 0.66 + 0.27 * open);
		for (let j = 0; j < 5; j++) {
			g.save();
			g.rotate((TAU * j) / 5 + (1 - open) * 0.33 + 0.09 * Math.sin(j * 2.1));
			const length = r * (0.3 + 0.7 * open) * (0.97 + 0.1 * Math.sin(j * 3.3));
			const width = r * (0.15 + 0.115 * open);
			const curl = r * (0.32 * (1 - open) + 0.12 * Math.sin(j * 1.8));
			g.beginPath();
			g.moveTo(0, 0);
			g.bezierCurveTo(
				length * 0.18,
				-width * 0.47,
				length * 0.62,
				-width * 1.18,
				length,
				curl - width * 0.47,
			);
			g.bezierCurveTo(
				length * 0.88,
				curl + width * 0.53,
				length * 0.61,
				width * 0.88,
				0,
				0,
			);
			const paint = g.createLinearGradient(0, 0, length, -width);
			paint.addColorStop(0, shade);
			paint.addColorStop(0.58, light);
			paint.addColorStop(1, "#fffaf0");
			g.fillStyle = paint;
			g.fill();

			g.strokeStyle = ink;
			g.globalAlpha = 0.46;
			g.lineWidth = Math.max(0.45, unit * 0.67);
			g.beginPath();
			g.moveTo(length * 0.1, 0);
			g.quadraticCurveTo(
				length * 0.55,
				-width * 0.16,
				length * 0.91,
				curl * 0.86,
			);
			g.stroke();
			g.restore();
		}
		g.fillStyle = pollen;
		g.beginPath();
		g.ellipse(0, 0, r * 0.13, r * 0.1, 0, 0, TAU);
		g.fill();
		for (let j = 0; j < 5; j++) {
			const a = (TAU * (j + 0.42)) / 5;
			const spread = r * (0.18 + 0.16 * open);
			const x = Math.cos(a) * spread;
			const y = Math.sin(a) * spread;
			g.lineWidth = r * 0.049;
			g.strokeStyle = light;
			g.beginPath();
			g.moveTo(0, 0);
			g.quadraticCurveTo(x * 0.62, y * 0.68 - r * 0.05, x, y);
			g.stroke();
			g.fillStyle = pollen;
			g.beginPath();
			g.ellipse(x, y, r * 0.07, r * 0.039, a, 0, TAU);
			g.fill();
		}
		g.restore();
	}

	function cluster(position: number, phase: number, side: number) {
		const node = pointOn(spine, position);
		for (const [i, [dx, dy, radius]] of [
			[-13, -10, 12],
			[2, -24, 19],
			[22, -13, 11],
		].entries()) {
			const pulse = Math.sin(t * 0.34 + phase + i) * unit * 0.4;
			const tip: Point = [
				node[0] + side * (dx * unit + pulse),
				node[1] + dy * unit + pulse * 0.36,
			];
			stem(
				[node, [node[0], node[1] - 9 * unit], [tip[0], tip[1] + 4 * unit], tip],
				1.25,
				greens[1],
			);
			const start = phase + i * 0.65;
			const spread = ease(start, start + 9, t);
			flower(
				tip,
				radius * unit,
				0.12 + side * 0.49 + pulse * 0.025,
				0.78 + spread * 0.22,
			);
		}
	}

	stem(spine, 3.5, bark);
	stem(
		[
			pointOn(spine, 0.15),
			pointOn(spine, 0.44),
			[W * 0.52 + flex * 0.58, H * 0.3 + lift],
			spine[3],
		],
		1.1,
		greens[2],
	);

	leaf(pointOn(spine, 0.27), -0.84, 78, 1);
	leaf(pointOn(spine, 0.28), 2.93, 108, 2);
	leaf(pointOn(spine, 0.51), -1.25, 94, 3);
	leaf(pointOn(spine, 0.52), 2.72, 105, 5);
	leaf(pointOn(spine, 0.74), -1.29, 75, 6);
	leaf(pointOn(spine, 0.76), 2.1, 67, 8);
	leaf(spine[3], -2.79, 38, 9);
	leaf(spine[3], 2.45, 25, 10);

	cluster(0.32, 2.5, -1);
	cluster(0.55, 0.2, 1);
	cluster(0.78, 1.32, -1);
};
