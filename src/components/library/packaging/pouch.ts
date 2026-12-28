import type { Beans } from "@/types/BeanTypes";
import { drawEmbroidery } from "./embroidery";

type Ink = { paper: string; title: string; small: string; dark: boolean };
// Each bag is printed in its bean's colour family, the same hue as the
// bean's square on Home and History (see colorSwatch in lib/utils).
const inks: Record<string, Ink> = {
	teal: { paper: "#2f5a55", title: "#f6ecd6", small: "#bfd5c6", dark: true },
	green: { paper: "#4b5f3e", title: "#f6edd5", small: "#d2dbb0", dark: true },
	blue: { paper: "#3d465d", title: "#f7ead4", small: "#d9cdb8", dark: true },
	yellow: { paper: "#d9b878", title: "#412c2c", small: "#624333", dark: false },
	red: { paper: "#984d42", title: "#fff1d8", small: "#f4d9a8", dark: true },
	purple: { paper: "#5a4663", title: "#f7ebdb", small: "#dcc6d9", dark: true },
	orange: { paper: "#c98a55", title: "#3a2620", small: "#5a3a2a", dark: false },
	gray: { paper: "#dfd1bb", title: "#392a38", small: "#685165", dark: false },
};
const noteInk: Record<string, keyof typeof inks> = {
	Fruity: "teal",
	Nutty: "red",
	Floral: "blue",
	Green: "green",
	Roasted: "yellow",
	Sour: "orange",
	Spices: "purple",
	Sweet: "yellow",
};

type Face = "front" | "right" | "back" | "left";
type Material = { artwork: HTMLCanvasElement; face: Face };
type Vertex = { x: number; y: number; z: number; u: number; v: number };
const textureWidth = 384;
const textureHeight = 512;

let grain: HTMLCanvasElement | undefined;
/** The speckle every bag's paper shares: drawing it is slower than the rest. */
function paperGrain() {
	if (grain) return grain;
	grain = document.createElement("canvas");
	grain.width = textureWidth;
	grain.height = textureHeight;
	const ctx = grain.getContext("2d")!;
	let seed = 77;
	const random = () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 4294967296;
	};
	for (let i = 0; i < 22000; i++) {
		ctx.fillStyle = i % 2 ? "#fff6e32f" : "#33221926";
		ctx.fillRect(
			random() * textureWidth,
			random() * textureHeight,
			random() * 1.3 + 0.25,
			0.52,
		);
	}
	return grain;
}

function wrappedText(
	ctx: CanvasRenderingContext2D,
	text: string,
	y: number,
	maxWidth: number,
	preferredSize: number,
) {
	const words = text.split(/\s+/).filter(Boolean);
	const setSize = (size: number) => {
		ctx.font = `500 ${size}px "Fraunces Variable", Fraunces, Georgia, serif`;
	};
	const width = (line: string) => ctx.measureText(line).width;
	// Every way to break the name into `count` lines, keeping the most even one.
	function balanced(count: number, allowOrphan: boolean) {
		let best: string[] | undefined;
		let bestWidth = Infinity;
		const visit = (start: number, left: number, lines: string[]) => {
			if (left === 1) {
				const all = [...lines, words.slice(start).join(" ")];
				const widest = Math.max(...all.map(width));
				// A lone short word ("El", "5") on its own line reads as a mistake.
				const orphan =
					all.length > 1 &&
					all.some((line) => !line.includes(" ") && line.length < 4);
				if (orphan && !allowOrphan) return;
				if (widest <= maxWidth && widest < bestWidth) {
					bestWidth = widest;
					best = all;
				}
				return;
			}
			for (let end = start + 1; end <= words.length - left + 1; end++)
				visit(end, left - 1, [...lines, words.slice(start, end).join(" ")]);
		};
		if (words.length >= count) visit(0, count, []);
		return best;
	}
	let size = preferredSize;
	let lines: string[] = [text];
	// Prefer one or two generous lines; only very long names drop to three.
	search: for (const [maxLines, floor, allowOrphan] of [
		[2, preferredSize * 0.7, false],
		[3, preferredSize * 0.45, false],
		[3, 18, true],
	] as const) {
		for (size = preferredSize; size >= floor; size -= 2) {
			setSize(size);
			for (let count = 1; count <= Math.min(maxLines, words.length); count++) {
				const found = balanced(count, allowOrphan);
				if (found) {
					lines = found;
					break search;
				}
			}
		}
	}
	lines.forEach((line, i) =>
		ctx.fillText(line, 43, y + i * size * 1.04, maxWidth),
	);
	return y + (lines.length - 1) * size * 1.04;
}

function material(
	bean: Beans,
	face: Face,
	index: number,
	status = "",
): Material {
	const canvas = document.createElement("canvas");
	canvas.width = textureWidth;
	canvas.height = textureHeight;
	const ctx = canvas.getContext("2d")!;
	const ink = inks[noteInk[bean.dominantNote ?? ""] ?? "gray"];
	const w = canvas.width;
	const h = canvas.height;

	ctx.fillStyle = ink.paper;
	ctx.fillRect(0, 0, w, h);
	// Delicate tonal changes at the shoulder, seal and base of a matte pouch.
	const body = ctx.createLinearGradient(0, 0, w, 0);
	body.addColorStop(0, "#21180946");
	body.addColorStop(0.09, "#35251413");
	body.addColorStop(0.31, "#fff8e726");
	body.addColorStop(0.64, "#fff8e700");
	body.addColorStop(0.93, "#281d1927");
	body.addColorStop(1, "#21180959");
	ctx.fillStyle = body;
	ctx.fillRect(0, 0, w, h);

	const shoulder = ctx.createLinearGradient(0, 35, 0, 190);
	shoulder.addColorStop(0, "#35231d26");
	shoulder.addColorStop(0.19, "#35231d04");
	shoulder.addColorStop(0.48, "#fff8e522");
	shoulder.addColorStop(1, "#fff8e500");
	ctx.fillStyle = shoulder;
	ctx.fillRect(0, 35, w, 155);
	const base = ctx.createLinearGradient(0, 447, 0, h);
	base.addColorStop(0, "#26170800");
	base.addColorStop(0.65, "#2617082b");
	base.addColorStop(1, "#26170869");
	ctx.fillStyle = base;
	ctx.fillRect(0, 447, w, 65);
	ctx.fillStyle = "#fff8eb55";
	ctx.fillRect(0, 35, w, 1.5);
	ctx.fillStyle = "#35251b42";
	ctx.fillRect(0, 37, w, 1);
	for (let y = 11; y < 33; y += 4) {
		ctx.fillStyle = "#21180919";
		ctx.fillRect(0, y, w, 1);
		ctx.fillStyle = "#fff8e92a";
		ctx.fillRect(0, y + 1, w, 1);
	}
	ctx.drawImage(paperGrain(), 0, 0);

	ctx.fillStyle = ink.small;
	ctx.font =
		'600 17px "Instrument Sans Variable", Instrument, Arial, sans-serif';
	const brand = bean.brand?.trim() || "Coffyyy";
	if (face === "front") {
		ctx.fillText(brand, 43, 103, 298);
		ctx.fillRect(43, 121, 298, 1);
		ctx.fillStyle = ink.title;
		wrappedText(ctx, bean.name || "Unnamed bean", 192, 298, 60);

		// A tiny stitched sprig positioned like a printer’s mark.
		const stitched = document.createElement("canvas");
		stitched.width = 640;
		stitched.height = 496;
		drawEmbroidery(stitched, index % 2 === 0);
		if (ink.dark) ctx.filter = "brightness(1.65) saturate(0.72)";
		ctx.drawImage(
			stitched,
			index % 2 ? 18 : 87,
			30,
			index % 2 ? 598 : 465,
			438,
			243,
			320,
			86,
			68,
		);
		ctx.filter = "none";

		ctx.fillStyle = ink.small;
		ctx.fillRect(43, 402, 298, 1);
		ctx.font =
			'600 19px "Instrument Sans Variable", Instrument, Arial, sans-serif';
		ctx.fillText(bean.origin?.[0] || "Coffee", 43, 432, 170);
		ctx.font =
			'400 16px "Instrument Sans Variable", Instrument, Arial, sans-serif';
		ctx.fillText(bean.process?.[0] || "", 43, 456, 220);
	} else if (face === "back") {
		ctx.fillText(brand, 43, 103, 298);
		ctx.fillRect(43, 121, 298, 1);
		ctx.fillStyle = ink.title;
		const nameEnd = wrappedText(ctx, bean.name || "Unnamed bean", 170, 298, 32);
		const flavours = bean.flavors?.slice(0, 3).join(", ");
		const rows: Array<[string, string | number | undefined]> = [
			["Origin", bean.origin?.join(", ")],
			["Process", bean.process?.join(", ")],
			["Tasting notes", flavours],
			["Roast", bean.roastLevel ?? undefined],
			["Your verdict", status],
		];
		const printed = rows.filter(([, value]) => value);
		const top = Math.max(nameEnd + 50, 232);
		const gap = Math.min(52, (462 - top) / Math.max(1, printed.length));
		for (const [i, [label, value]] of printed.entries()) {
			const y = top + i * gap;
			ctx.font =
				'600 12px "Instrument Sans Variable", Instrument, Arial, sans-serif';
			ctx.fillStyle = ink.small;
			ctx.fillText(label, 43, y);
			ctx.fillStyle = ink.title;
			if (typeof value === "number") {
				// A printed roast scale, filled to this coffee's level.
				for (let dot = 0; dot < 10; dot++) {
					ctx.globalAlpha = dot < value ? 0.9 : 0.22;
					ctx.fillRect(43 + dot * 15, y + 9, 9, 9);
				}
				ctx.globalAlpha = 1;
			} else {
				ctx.font =
					'500 17px "Instrument Sans Variable", Instrument, Arial, sans-serif';
				ctx.fillText(value!, 43, y + 22, 297);
			}
		}
		ctx.fillStyle = ink.small;
		ctx.fillRect(43, 470, 298, 1);
	} else {
		const fold = ctx.createLinearGradient(0, 0, w, 0);
		fold.addColorStop(0, "#1a151432");
		fold.addColorStop(0.46, "#180f0d6f");
		fold.addColorStop(0.5, "#fff8e32f");
		fold.addColorStop(0.54, "#24191532");
		fold.addColorStop(1, "#170d0b4a");
		ctx.fillStyle = fold;
		ctx.fillRect(0, 0, w, h);
	}
	return { artwork: canvas, face };
}

export function createPouch(bean: Beans, back: boolean, status = "") {
	const faces: Face[] = back ? ["right", "back"] : ["front", "left"];
	return faces.map((face) => material(bean, face, bean.id, status));
}

function vertex(face: Face, u: number, v: number, angle: number): Vertex {
	const shoulder = Math.min(1, v / 0.26);
	const width =
		0.836 + 0.055 * Math.sin(Math.PI * shoulder) + 0.046 * v - 0.022 * v ** 6;
	const depth = 0.018 + 0.154 * Math.sin(Math.PI * (v * 0.86)) ** 1.16;
	const wrinkle = Math.sin(u * 10 + v * 14) * Math.sin(Math.PI * v) * 0.007;
	const wide = (u - 0.5) * width;
	const belly = depth * (0.74 + 0.3 * Math.sin(Math.PI * u)) + wrinkle;
	let x = wide;
	let z = belly;
	if (face === "back") {
		x = -wide;
		z = -belly;
	}
	if (face === "right" || face === "left") {
		const side = face === "right" ? 1 : -1;
		const front =
			depth * 0.74 +
			Math.sin(v * 14 + (side === 1 ? 10 : 0)) * Math.sin(Math.PI * v) * 0.007;
		const back =
			-depth * 0.74 -
			Math.sin(v * 14 + (side === 1 ? 0 : 10)) * Math.sin(Math.PI * v) * 0.007;
		const t = side === 1 ? u : 1 - u;
		x = side * (width * 0.5 - Math.sin(Math.PI * u) * depth * 0.25);
		z = front * (1 - t) + back * t;
	}
	const y =
		(v - 0.53) * 1.22 +
		Math.sin((x / width + 0.5) * Math.PI) *
			(v > 0.9 ? 0.015 : -0.016 * Math.max(0, 1 - v * 4));
	const cos = Math.cos(angle);
	const sin = Math.sin(angle);
	const xx = x * cos + z * sin;
	const zz = z * cos - x * sin;
	const yy = y - zz * 0.075;
	const scale = 1 / (1 - zz * 0.29);
	return {
		x: xx * scale,
		y: yy * scale,
		z: zz,
		u: u * textureWidth,
		v: v * textureHeight,
	};
}

function triangle(
	ctx: CanvasRenderingContext2D,
	texture: HTMLCanvasElement,
	a: Vertex,
	b: Vertex,
	c: Vertex,
) {
	const du1 = b.u - a.u;
	const dv1 = b.v - a.v;
	const du2 = c.u - a.u;
	const dv2 = c.v - a.v;
	const det = du1 * dv2 - du2 * dv1;
	const abx = b.x - a.x;
	const aby = b.y - a.y;
	const acx = c.x - a.x;
	const acy = c.y - a.y;
	if (abx * acy - aby * acx <= 0) return;
	const ax = (abx * dv2 - acx * dv1) / det;
	const ay = (aby * dv2 - acy * dv1) / det;
	const bx = (acx * du1 - abx * du2) / det;
	const by = (acy * du1 - aby * du2) / det;
	const cx = (a.x + b.x + c.x) / 3;
	const cy = (a.y + b.y + c.y) / 3;
	ctx.save();
	ctx.beginPath();
	// Overlap the shared edge very slightly to avoid bright mesh seams.
	const overlap = 0.066;
	ctx.moveTo(a.x + (a.x - cx) * overlap, a.y + (a.y - cy) * overlap);
	ctx.lineTo(b.x + (b.x - cx) * overlap, b.y + (b.y - cy) * overlap);
	ctx.lineTo(c.x + (c.x - cx) * overlap, c.y + (c.y - cy) * overlap);
	ctx.closePath();
	ctx.clip();
	ctx.transform(
		ax,
		ay,
		bx,
		by,
		a.x - ax * a.u - bx * a.v,
		a.y - ay * a.u - by * a.v,
	);
	ctx.drawImage(texture, 0, 0);
	ctx.restore();
}

export function drawPouch(
	canvas: HTMLCanvasElement,
	surfaces: Material[],
	angle: number,
) {
	const ctx = canvas.getContext("2d");
	if (!ctx) return;
	const w = canvas.width;
	const h = canvas.height;
	ctx.clearRect(0, 0, w, h);
	ctx.save();
	ctx.translate(w * 0.5, h * 0.49);
	ctx.scale(h * 0.66, h * 0.66);
	// The shadow belongs at the foot of the object, on the same virtual surface.
	ctx.save();
	ctx.translate(0.065, 0.59);
	ctx.scale(1, 0.17);
	const shadow = ctx.createRadialGradient(0, 0, 0.07, 0, 0, 0.56);
	shadow.addColorStop(0, "#1d1a13ab");
	shadow.addColorStop(0.55, "#1a160f4e");
	shadow.addColorStop(1, "#1a160f00");
	ctx.fillStyle = shadow;
	ctx.fillRect(-0.56, -0.56, 1.12, 1.12);
	ctx.restore();
	// Tight occlusion where the gusset meets the ledge.
	ctx.save();
	ctx.translate(0.025, 0.583);
	ctx.scale(1, 0.055);
	const contact = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.47);
	contact.addColorStop(0, "#15110bb0");
	contact.addColorStop(0.7, "#15110b55");
	contact.addColorStop(1, "#15110b00");
	ctx.fillStyle = contact;
	ctx.fillRect(-0.47, -0.47, 0.94, 0.94);
	ctx.restore();
	for (const { face, artwork } of surfaces) {
		const width = face === "front" || face === "back" ? 12 : 5;
		const height = 14;
		const grid = Array.from({ length: height + 1 }, (_, row) =>
			Array.from({ length: width + 1 }, (_, column) =>
				vertex(face, column / width, row / height, angle),
			),
		);
		for (let y = 0; y < height; y++) {
			for (let x = 0; x < width; x++) {
				const a = grid[y][x];
				const b = grid[y][x + 1];
				const c = grid[y + 1][x];
				const d = grid[y + 1][x + 1];
				triangle(ctx, artwork, a, b, c);
				triangle(ctx, artwork, b, d, c);
			}
		}
	}
	ctx.restore();
}
