import type { Planting } from "@/components/ornament/draw";
import {
	type Cherry,
	type Point,
	type Stroke,
	sew,
} from "@/components/ornament/stitches";
import type { Side } from "@/looks/looks";

/**
 * Whitework's gardens: the embroidered branches on the page now, as something
 * that can be dyed. The emerald cherry on one of them comes undone when it is
 * pressed, and its thread becomes a bird (flight.ts, loaded only then).
 */
type Bed = {
	canvas: HTMLCanvasElement;
	ctx: CanvasRenderingContext2D;
	planting: Planting;
	side: Side;
	/** Device pixels per css pixel. */
	ratio: number;
	/** The embroidery is still making itself. */
	growing: boolean;
};
type Cloth = keyof Planting;
/** Threads of one cloth waiting to be laid over another, nearest first. */
type Wave = {
	cloth: Cloth;
	strokes: Stroke[];
	reach: number[];
	next: number;
	age: number;
	speed: number;
};

/** Css pixels a dye runs in a second. */
const RUN = 210;
const FADE = 560;

export class Garden {
	readonly side: Side;
	readonly flowers: Point[];
	readonly perches: Point[];
	readonly cherry: Cherry | null;
	/** Flowers the bird has drunk from, by index. */
	readonly drunk = new Set<number>();
	growing: boolean;
	private bed: Bed;
	private last: DOMRect | null = null;
	private waves: Wave[] = [];
	private images = new Map<Cloth, CanvasPattern>();

	constructor(bed: Bed) {
		this.bed = bed;
		this.side = bed.side;
		this.growing = bed.growing;
		const { flowers, perches, cherry } = bed.planting.kept();
		this.flowers = flowers;
		this.perches = perches;
		this.cherry = cherry;
	}

	/** Its box on screen, or where it last was once the page has turned. */
	get box() {
		if (this.bed.canvas.isConnected || !this.last)
			this.last = this.bed.canvas.getBoundingClientRect();
		return this.last;
	}

	/** The finished cloth as a paint: a thread drawn with it lands exactly on
	 * what that thread looks like there, whatever lies on top of it. */
	private paint(cloth: Cloth) {
		const made = this.images.get(cloth);
		if (made) return made;
		const { canvas, ctx, ratio, planting } = this.bed;
		const image = document.createElement("canvas");
		image.width = canvas.width;
		image.height = canvas.height;
		const own = image.getContext("2d");
		if (!own) return null;
		own.setTransform(ratio, 0, 0, ratio, 0, 0);
		const { strokes } = planting[cloth]();
		sew(own, strokes, 0, strokes.length);
		const pattern = ctx.createPattern(image, "no-repeat");
		if (!pattern) return null;
		pattern.setTransform(new DOMMatrix().scale(1 / ratio));
		this.images.set(cloth, pattern);
		return pattern;
	}

	/** Get a cloth ready ahead of time; making one takes a moment. */
	prepare(cloth: Cloth) {
		this.paint(cloth);
	}

	/** Run a colour out from `from` along every thread that `mine` accepts. */
	private run(
		cloth: Cloth,
		speed: number,
		from: Point,
		mine: (at: Point) => boolean,
	) {
		const found: [number, Stroke][] = [];
		for (const stroke of this.bed.planting[cloth]().strokes) {
			const at: Point = [
				(stroke[0] + stroke[2]) / 2,
				(stroke[1] + stroke[3]) / 2,
			];
			if (mine(at))
				found.push([Math.hypot(at[0] - from[0], at[1] - from[1]), stroke]);
		}
		found.sort((a, b) => a[0] - b[0]);
		this.waves.push({
			cloth,
			strokes: found.map(([, stroke]) => stroke),
			reach: found.map(([reach]) => reach),
			next: 0,
			age: 0,
			speed,
		});
	}

	/** The flower's own leaves, and all that is nearer to it than to another. */
	dye(flower: number) {
		this.drunk.add(flower);
		this.run("dyed", RUN, this.flowers[flower], (at) => {
			let nearest = 0;
			let least = Number.POSITIVE_INFINITY;
			for (const [i, [x, y]] of this.flowers.entries()) {
				const far = Math.hypot(x - at[0], y - at[1]);
				if (far < least) [nearest, least] = [i, far];
			}
			return nearest === flower;
		});
	}

	/** Back to white, from the cherry outwards. */
	fade(from: Point) {
		this.drunk.clear();
		this.waves = [];
		this.run("kept", FADE, from, () => true);
	}

	/** Sews the cherry over in white, or back in emerald. */
	cherryTo(cloth: "kept" | "loose", done: number) {
		if (!this.cherry) return;
		const { from, to } = this.cherry;
		sew(
			this.bed.ctx,
			this.bed.planting[cloth]().strokes,
			from,
			from + Math.ceil((to - from) * done),
		);
	}

	/** All at once, for when motion is off. */
	set(cloth: Cloth) {
		const { canvas, ctx, ratio, planting } = this.bed;
		this.waves = [];
		this.drunk.clear();
		if (cloth === "dyed")
			for (const i of this.flowers.keys()) this.drunk.add(i);
		ctx.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
		const { strokes } = planting[cloth]();
		sew(ctx, strokes, 0, strokes.length);
	}

	get busy() {
		return this.waves.length > 0;
	}

	/** Moves the dye along. */
	advance(dt: number) {
		if (!this.busy) return;
		const { ctx } = this.bed;
		ctx.save();
		ctx.lineCap = "round";
		for (const wave of this.waves) {
			const paint = this.paint(wave.cloth);
			if (!paint) continue;
			wave.age += dt;
			// Creeps out of the flower, then runs.
			const front = wave.speed * wave.age * Math.min(1, 0.35 + wave.age * 0.6);
			ctx.strokeStyle = paint;
			while (
				wave.next < wave.strokes.length &&
				wave.reach[wave.next] <= front
			) {
				const [x0, y0, x1, y1, width] = wave.strokes[wave.next++];
				ctx.lineWidth = width + 0.7;
				ctx.beginPath();
				ctx.moveTo(x0, y0);
				ctx.lineTo(x1, y1);
				ctx.stroke();
			}
		}
		ctx.restore();
		const done = this.waves.filter((w) => w.next >= w.strokes.length);
		if (!done.length) return;
		this.waves = this.waves.filter((w) => w.next < w.strokes.length);
		if (this.busy) return;
		// Threads laid over others leave a soft edge; sew the end result clean.
		if (this.drunk.size === this.flowers.length) {
			const drunk = [...this.drunk];
			this.set("dyed");
			for (const i of drunk) this.drunk.add(i);
			this.images.clear();
		} else if (done.some((w) => w.cloth === "kept")) {
			this.set("kept");
			this.images.clear();
		}
	}
}

/** Every garden on the page, and whether the cherry's thread is loose. */
const gardens = new Set<Garden>();
const listeners = new Set<() => void>();
let loose = false;

const tell = () => {
	for (const listener of listeners) listener();
};

export const isLoose = () => loose;
export const allGardens = (): ReadonlySet<Garden> => gardens;

export function setLoose(next: boolean) {
	loose = next;
	tell();
}

export function watchGardens(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

export function plant(bed: Bed) {
	const garden = new Garden(bed);
	gardens.add(garden);
	tell();
	return garden;
}

export function uproot(garden: Garden) {
	gardens.delete(garden);
	tell();
}
