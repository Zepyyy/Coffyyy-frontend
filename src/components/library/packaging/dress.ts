import { sew } from "@/components/ornament/stitches";
import { embroider } from "@/components/ornament/whitework";
import type { LookId } from "@/looks/looks";
import type { Beans } from "@/types/BeanTypes";
import { drawEmbroidery } from "./embroidery";

export type Ink = {
	cloth: string;
	title: string;
	small: string;
};
type Family =
	| "teal"
	| "green"
	| "blue"
	| "yellow"
	| "red"
	| "purple"
	| "pink"
	| "orange"
	| "gray";

/** Same families as the bean's swatch on Home and History (lib/utils). */
const FAMILY: Record<string, Family> = {
	Fruity: "teal",
	Nutty: "red",
	Floral: "blue",
	Green: "green",
	Roasted: "yellow",
	Sour: "orange",
	Spices: "purple",
	Sweet: "pink",
};

const amber = { cloth: "#d9b878", title: "#412c2c", small: "#624333" };
const PAPERS: Record<Family, Ink> = {
	teal: { cloth: "#2f5a55", title: "#f6ecd6", small: "#bfd5c6" },
	green: { cloth: "#4b5f3e", title: "#f6edd5", small: "#d2dbb0" },
	blue: { cloth: "#3d465d", title: "#f7ead4", small: "#d9cdb8" },
	yellow: amber,
	pink: amber,
	red: { cloth: "#984d42", title: "#fff1d8", small: "#f4d9a8" },
	purple: { cloth: "#5a4663", title: "#f7ebdb", small: "#dcc6d9" },
	orange: { cloth: "#c98a55", title: "#3a2620", small: "#5a3a2a" },
	gray: { cloth: "#dfd1bb", title: "#392a38", small: "#685165" },
};
const aubergine = { title: "#2b2142", small: "#4b4163" };
const white = { title: "#ffffff", small: "#ece6f5" };
const LINENS: Record<Family, Ink> = {
	teal: { cloth: "#9d5276", ...white },
	green: { cloth: "#b4c4b2", ...aubergine },
	blue: { cloth: "#aab0e0", ...aubergine },
	yellow: { cloth: "#4d4359", ...white },
	red: { cloth: "#cabeb6", ...aubergine },
	purple: { cloth: "#6b4379", ...white },
	pink: { cloth: "#e2bdd1", ...aubergine },
	orange: { cloth: "#dddbb2", ...aubergine },
	gray: { cloth: "#e2e0e9", ...aubergine },
};
const channels = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const mix = (a: string, b: string, t: number) => {
	const to = channels(b);
	return `#${channels(a)
		.map((v, i) =>
			Math.round(v + (to[i] - v) * t)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
};
const luminance = (hex: string) => {
	const [r, g, b] = channels(hex).map((v) => (v / 255) ** 2.2);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export type Dress = {
	look: LookId;
	display: string;
	text: string;
	/** What the folds and highlights are tinted with. */
	dark: string;
	light: string;
	ink: (note: string | null | undefined) => Ink;
	/** The ornament on the front, below the name. */
	decorate: (ctx: CanvasRenderingContext2D, ink: Ink, bean: Beans) => void;
};

/** How the current look prints its coffee bags. */
export function currentDress(): Dress {
	const root = document.documentElement;
	const css = getComputedStyle(root);
	const read = (name: string) => css.getPropertyValue(name).trim();
	const look = root.dataset.look as LookId;
	const warm = look === "original";
	return {
		look,
		display: read("--face-display"),
		text: read("--face-text"),
		dark: warm ? "#24190e" : "#1e1533",
		light: warm ? "#fff8e7" : "#ffffff",
		ink(note) {
			const family = FAMILY[note ?? ""] ?? "gray";
			return (warm ? PAPERS : LINENS)[family];
		},
		decorate(ctx, ink, bean) {
			const index = bean.id;
			ctx.save();
			if (look === "original") {
				// A tiny stitched sprig positioned like a printer's mark.
				const stitched = document.createElement("canvas");
				stitched.width = 640;
				stitched.height = 496;
				drawEmbroidery(stitched, index % 2 === 0);
				if (luminance(ink.cloth) < 0.2)
					ctx.filter = "brightness(1.65) saturate(0.72)";
				const [x, w] = index % 2 ? [18, 598] : [87, 465];
				ctx.drawImage(stitched, x, 30, w, 438, 243, 320, 86, 68);
			} else {
				ctx.translate(178, 270);
				const strokes = embroider(
					index % 2 ? "sprig" : "posy",
					176,
					124,
					{
						white: [mix(ink.cloth, "#000000", 0.28), "#f6f4fb", "#ffffff"],
						emerald: ["#0a5c45", "#0f9169", "#63d3aa"],
					},
					// A bean you love earns the emerald.
					{ accent: bean.status === "Excellent" },
				).strokes;
				sew(ctx, strokes, 0, strokes.length);
			}
			ctx.restore();
		},
	};
}
