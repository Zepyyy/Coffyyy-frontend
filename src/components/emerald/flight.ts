import {
	type Point,
	sew,
	type Stroke,
	type Thread,
} from "@/components/ornament/stitches";
import { Bird, billTip, footing, type Pose } from "./bird";
import {
	allGardens,
	type Garden,
	isLoose,
	setLoose,
	watchGardens,
} from "./garden";

/**
 * The emerald cherry comes undone. Its thread runs out in loops and sews a
 * hummingbird, which drinks from every white flower it can see; each one dyes
 * its own leaves. Then it lives here, sitting on the lavender, until the cherry
 * is pressed again and it winds itself back in.
 */
const THREAD: Thread = ["#0a5c45", "#0f9169", "#63d3aa"];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
/** Leaves and arrives at rest. */
const ease = (t: number) =>
	clamp(t) ** 3 * (10 - 15 * clamp(t) + 6 * clamp(t) ** 2);
const between = (a: number, b: number) => a + Math.random() * (b - a);

/** Where something in a garden is on screen right now. */
const place = (garden: Garden, [x, y]: Point): Point => {
	const { left, top } = garden.box;
	return [left + x, top + y];
};

/** One thing it is doing; returns true when that is done. */
type Act = (dt: number) => boolean;

const HOVER = { pitch: 0.66, nod: -0.5, fan: 0.55 };
const SIP = { pitch: 0.42, nod: -0.5, fan: 0.9 };
const DASH = { pitch: 0.12, nod: -0.06, fan: 0.05 };
const SIT = { pitch: 0.98, nod: -0.86, fan: 0 };
/** Seconds the cherry takes to become a bird. */
const HATCH = 2.5;

class Flight {
	private canvas = document.createElement("canvas");
	private ctx = this.canvas.getContext("2d");
	private ratio = 1;
	private frame = 0;
	private nap = 0;
	/** Seconds to hold still, set by an act that has nothing to move. */
	private sleep = 0;
	private last = 0;
	private phase = 0;
	private bird: Bird;
	private pose: Pose;
	private facing = 1;
	private act: Act;
	private rest: { garden: Garden; at: Point } | null = null;
	private visiting: Garden | null = null;
	/** The garden whose cherry it has been called back to. */
	private home: Garden | null = null;
	private trail: { x: number; y: number; age: number }[] = [];
	private pointer: { x: number; y: number; still: number } | null = null;
	private curious = 0;
	private away = false;
	private still: boolean;
	private stop: (() => void)[] = [];

	constructor(garden: Garden, still: boolean) {
		this.still = still;
		this.bird = new Bird(garden.side);
		this.pose = {
			x: 0,
			y: 0,
			scale: window.innerWidth < 640 ? 0.74 : 1,
			facing: 1,
			look: 1,
			beat: null,
			sewn: 0,
			...HOVER,
		};
		this.canvas.setAttribute("aria-hidden", "true");
		this.canvas.dataset.emerald = "";
		// Over the page, under the header.
		this.canvas.style.cssText =
			"position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45";
		document.body.append(this.canvas);
		this.listen();
		this.fit();
		this.act = this.hatch(garden);
		if (still) this.settleStill();
		else this.wake();
	}

	private listen() {
		const on = <K extends keyof WindowEventMap>(
			type: K,
			hear: (event: WindowEventMap[K]) => void,
		) => {
			window.addEventListener(type, hear, { passive: true });
			this.stop.push(() => window.removeEventListener(type, hear));
		};
		on("resize", () => {
			this.fit();
			this.wake();
		});
		on("scroll", () => this.wake());
		on("pointermove", ({ clientX: x, clientY: y, pointerType }) => {
			if (pointerType === "touch") return;
			this.pointer = { x, y, still: 0 };
			if (this.near(x, y) < 260) this.wake();
		});
		on("pointerdown", ({ clientX, clientY, target }) => {
			const busy =
				target instanceof Element &&
				target.closest("a,button,input,label,select,textarea,[role=dialog]");
			if (!busy && this.rest && this.near(clientX, clientY) < 46) this.show();
		});
		this.stop.push(watchGardens(() => this.gardensChanged()));
	}

	private near(x: number, y: number) {
		return Math.hypot(x - this.pose.x, y - this.pose.y);
	}

	private fit() {
		this.ratio = Math.min(2, window.devicePixelRatio || 1);
		this.canvas.width = Math.round(window.innerWidth * this.ratio);
		this.canvas.height = Math.round(window.innerHeight * this.ratio);
	}

	/** Keeps it over the page, clear of the header. */
	private inside([x, y]: Point): Point {
		const m = 58 * this.pose.scale;
		return [
			Math.max(m, Math.min(window.innerWidth - m, x)),
			Math.max(64 + m, Math.min(window.innerHeight - m, y)),
		];
	}

	private visible([x, y]: Point) {
		const foot = window.innerWidth < 640 ? 90 : 20;
		return (
			x > 12 &&
			x < window.innerWidth - 12 &&
			y > 76 &&
			y < window.innerHeight - foot
		);
	}

	/* ---- What it does ---------------------------------------------------- */

	/** A line that curls twice on its way from the cherry to the bird. */
	private curl(from: Point, to: Point): Point[] {
		const radius = 24 * this.pose.scale;
		const points: Point[] = [];
		for (let i = 0; i <= 120; i++) {
			const t = i / 120;
			const a = t * Math.PI * 4;
			const swell = Math.sin(t * Math.PI) ** 0.7 * radius;
			points.push([
				mix(from[0], to[0], t) + Math.sin(a) * swell * 1.25,
				mix(from[1], to[1], t) - (1 - Math.cos(a)) * swell,
			]);
		}
		return points;
	}

	/** `t` from 0, a cherry, to 1, a bird. Runs backwards just as well. */
	private unwind(garden: Garden, line: Point[], t: number) {
		const head = ease(clamp(t / 0.42));
		const tail = ease(clamp((t - 0.46) / 0.42));
		const n = line.length - 1;
		const [x0, y0] = garden.cherry ? place(garden, garden.cherry.at) : line[0];
		const [dx, dy] = [x0 - line[0][0], y0 - line[0][1]];
		const strokes: Stroke[] = [];
		const from = Math.floor(tail * n);
		const to = Math.ceil(head * n);
		for (const [shift, width, tone] of [
			[0.8, 1.9, 0],
			[0, 1.7, 1],
			[-0.3, 0.6, 2],
		] as const)
			for (let i = from; i < to; i++) {
				const [a, b] = [line[i], line[i + 1]];
				strokes.push([
					a[0] + dx,
					a[1] + dy + shift,
					b[0] + dx,
					b[1] + dy + shift,
					width,
					THREAD[tone],
				]);
			}
		if (this.ctx) sew(this.ctx, strokes, 0, strokes.length);
		// The thread feeds in at the tail, where the sewing starts.
		const { pitch, scale } = this.pose;
		this.pose.beat ??= [0, 0];
		this.pose.x = line[n][0] + dx + Math.cos(pitch) * 25 * scale;
		this.pose.y = line[n][1] + dy - Math.sin(pitch) * 25 * scale;
		this.pose.sewn = clamp((t - 0.38) / 0.54);
	}

	private hatchSpot(garden: Garden): [Point, Point] {
		const from = garden.cherry ? place(garden, garden.cherry.at) : [0, 0];
		const { scale } = this.pose;
		// Where the thread ends; the bird hangs up and to the right of it.
		const [x, y] = this.inside([from[0] - 118 * scale, from[1] - 82 * scale]);
		return [from as Point, [x - 20 * scale, y + 15 * scale]];
	}

	private hatch(garden: Garden): Act {
		const [from, to] = this.hatchSpot(garden);
		const line = this.curl(from, to);
		this.facing = this.pose.facing = 1;
		let t = 0;
		garden.prepare("loose");
		return (dt) => {
			t = Math.min(1, t + dt / HATCH);
			this.lean(HOVER, 1);
			garden.cherryTo("loose", clamp(t / 0.44));
			this.unwind(garden, line, t);
			if (t > 0.86) this.flap(dt);
			if (t < 1) return false;
			garden.prepare("dyed");
			return true;
		};
	}

	/** A quick curved flight that ends dead still. */
	private dash(
		target: () => Point,
		after?: () => void,
		bow = between(-0.22, 0.22),
	): Act {
		const { x: x0, y: y0 } = this.pose;
		const [tx, ty] = target();
		const far = Math.hypot(tx - x0, ty - y0);
		const long = Math.max(0.42, Math.min(1.35, 0.34 + far / 820));
		if (Math.abs(tx - x0) > 14) this.facing = Math.sign(tx - x0);
		let t = 0;
		return (dt) => {
			t = Math.min(1, t + dt / long);
			const [x1, y1] = target();
			const s = ease(t);
			const side = Math.sin(s * Math.PI) * far * bow;
			const [ux, uy] = [(x1 - x0) / (far || 1), (y1 - y0) / (far || 1)];
			this.pose.x = mix(x0, x1, s) - uy * side;
			this.pose.y = mix(y0, y1, s) + ux * side;
			this.lean(far > 60 && t > 0.08 && t < 0.62 ? DASH : HOVER, dt * 11);
			this.flap(dt);
			if (far > 60) this.trail.push({ x: this.pose.x, y: this.pose.y, age: 0 });
			if (t < 1) return false;
			after?.();
			return true;
		};
	}

	/** Bill to the flower, three small draughts, and the dye runs. */
	private drink(garden: Garden, flower: number): Act {
		const bloom = () => place(garden, garden.flowers[flower]);
		// Comes from its own side, unless that side is off the page.
		const [fx] = bloom();
		const room = 96 * this.pose.scale;
		let side = this.pose.x < fx ? 1 : -1;
		if (side === 1 && fx < room) side = -1;
		if (side === -1 && fx > window.innerWidth - room) side = 1;
		const stand = (back: number) => (): Point => {
			const sip: Pose = {
				...this.pose,
				...SIP,
				facing: side,
				look: 1,
				x: 0,
				y: 0,
			};
			const [bx, by] = billTip(sip);
			const [x, y] = bloom();
			return [x - bx - side * back, y - by - back * 0.1];
		};
		this.visiting = garden;
		let t = 0;
		let dyed = false;
		return this.then(
			this.dash(stand(16), () => {
				this.facing = side;
			}),
			(dt) => {
				t += dt;
				const dip = t < 0.18 ? 0 : 0.5 - 0.5 * Math.cos((t - 0.18) * 5.6);
				const [x, y] = stand(mix(13, -2, clamp(dip * 1.25)))();
				this.pose.x = mix(this.pose.x, x, clamp(dt * 16));
				this.pose.y = mix(this.pose.y, y, clamp(dt * 16));
				this.lean(SIP, dt * 9);
				this.flap(dt);
				if (!dyed && t > 0.62) {
					dyed = true;
					garden.dye(flower);
				}
				return t > 2.3;
			},
		);
	}

	private then(...acts: Act[]): Act {
		let i = 0;
		return (dt) => {
			if (acts[i](dt)) i++;
			return i === acts.length;
		};
	}

	/** Hangs in the air for a moment. */
	private hover(long: number, at?: () => Point): Act {
		let t = 0;
		const { x, y } = this.pose;
		return (dt) => {
			t += dt;
			const [hx, hy] = at?.() ?? [x, y];
			this.pose.x = mix(
				this.pose.x,
				hx + Math.sin(t * 2.1) * 1.6,
				clamp(dt * 8),
			);
			this.pose.y = mix(
				this.pose.y,
				hy + Math.sin(t * 3.7) * 2.2,
				clamp(dt * 8),
			);
			this.lean(HOVER, dt * 8);
			this.flap(dt);
			return t > long;
		};
	}

	/** Folds its wings on a stem and looks about. */
	private sit(garden: Garden, perch: Point): Act {
		const { left, width } = garden.box;
		const inward = left + perch[0] < window.innerWidth / 2 ? 1 : -1;
		// On Home's cloth it looks back at the words.
		const facing = width < window.innerWidth * 0.9 ? -1 : inward;
		const seat = (): Point => {
			const pose: Pose = { ...this.pose, ...SIT, facing, x: 0, y: 0 };
			const [fx, fy] = footing(pose);
			const [x, y] = place(garden, perch);
			return [x - fx, y - fy];
		};
		let landed = false;
		let leaveAt = 0;
		let glanceAt = 0;
		let look = 1;
		return this.then(
			this.dash(() => {
				const [x, y] = seat();
				return [x, y - 9];
			}),
			(dt) => {
				const [x, y] = seat();
				this.facing = facing;
				this.pose.y = Math.min(y, this.pose.y + dt * 34);
				this.pose.x = mix(this.pose.x, x, clamp(dt * 14));
				this.lean(SIT, dt * 12);
				this.flap(dt);
				return this.pose.y >= y - 0.2;
			},
			(dt) => {
				this.rest = { garden, at: perch };
				this.pose.beat = null;
				[this.pose.x, this.pose.y] = seat();
				const now = performance.now() / 1000;
				if (!landed) {
					landed = true;
					leaveAt = now + between(22, 45);
					glanceAt = now + between(1.5, 4);
				}
				if (now >= glanceAt) {
					look = -look;
					glanceAt = now + (look < 0 ? between(0.7, 1.8) : between(3, 8));
				}
				const eye = this.watch(facing) ?? { look, nod: SIT.nod };
				this.lean({ ...SIT, nod: eye.nod }, dt * 9);
				this.turnHead(eye.look, dt);
				if (now >= leaveAt) {
					this.rest = null;
					return true;
				}
				// Nothing moves until it looks round again, so draw nothing.
				if (
					this.pose.look === eye.look &&
					Math.abs(this.pose.nod - eye.nod) < 0.004 &&
					Math.abs(this.pose.pitch - SIT.pitch) < 0.004 &&
					!this.trail.length &&
					(this.pointer?.still ?? 9) > 2
				)
					this.sleep = Math.min(glanceAt, leaveAt) - now;
				return false;
			},
		);
	}

	/** Its eye on a pointer that comes close. */
	private watch(facing: number) {
		const { pointer, pose } = this;
		if (!pointer || this.near(pointer.x, pointer.y) > 230) return null;
		const dx = (pointer.x - pose.x) * facing;
		const look = dx < 0 ? -1 : 1;
		const angle = Math.atan2(-(pointer.y - pose.y + 18), Math.abs(dx) + 12);
		// Undo the body's own tilt; a head turned round is mirrored with it.
		const nod = look > 0 ? angle - SIT.pitch : -angle - SIT.pitch;
		return {
			look,
			nod:
				look > 0
					? Math.max(-1.6, Math.min(0, nod))
					: Math.max(-1.7, Math.min(-0.3, nod)),
		};
	}

	/** Its display flight: a climb, then a deep looping dive. */
	private show() {
		this.rest = null;
		const { x: x0, y: y0 } = this.pose;
		const wide = (x0 < window.innerWidth / 2 ? 1 : -1) * 74 * this.pose.scale;
		let t = 0;
		this.go((dt) => {
			t = Math.min(1, t + dt / 1.9);
			const a = ease(t) * Math.PI * 4;
			const [px] = [this.pose.x];
			const [x, y] = this.inside([
				x0 + wide * Math.sin(a) * Math.sin(t * Math.PI) ** 0.4,
				y0 -
					Math.abs(wide) *
						0.72 *
						(1 - Math.cos(a / 2)) *
						Math.sin(t * Math.PI) ** 0.4,
			]);
			[this.pose.x, this.pose.y] = [x, y];
			if (Math.abs(x - px) > 0.7) this.facing = Math.sign(x - px);
			this.lean(DASH, dt * 8);
			this.flap(dt);
			this.trail.push({ x, y, age: -0.5 });
			return t >= 1;
		});
	}

	/** Comes to look at a pointer that holds still among the leaves. */
	private greet({ x, y }: { x: number; y: number }): Act {
		this.curious = 24;
		this.rest = null;
		const side = this.pose.x < x ? 1 : -1;
		const at = (): Point => {
			const pose: Pose = {
				...this.pose,
				...HOVER,
				facing: side,
				look: 1,
				x: 0,
				y: 0,
			};
			const [bx, by] = billTip(pose);
			return [x - bx - side * 13, y - by - 3];
		};
		const stay = this.hover(2.6, at);
		return this.then(
			this.dash(at, () => {
				this.facing = side;
			}),
			(dt) => {
				const p = this.pointer;
				// Move, and it is gone.
				return stay(dt) || !p || Math.hypot(p.x - x, p.y - y) > 26;
			},
		);
	}

	private leave(): Act {
		this.away = true;
		const x = this.pose.x + this.facing * 260;
		return this.dash(() => [x, -120], undefined, 0.12);
	}

	/** What next: thirst first, then rest. */
	private decide(): Act {
		this.visiting = null;
		if (this.home) return this.goHome(this.home);
		const gardens = [...allGardens()];
		if (!gardens.length)
			return this.away
				? () => {
						this.sleep = 60;
						return allGardens().size > 0;
					}
				: this.leave();
		if (this.away) {
			// Back in over the top of the page.
			this.away = false;
			[this.pose.x, this.pose.y] = [
				window.innerWidth * between(0.55, 0.8),
				-80,
			];
		}
		let best: { garden: Garden; flower: number; far: number } | null = null;
		const seats: { garden: Garden; perch: Point; far: number }[] = [];
		for (const garden of gardens) {
			for (const [flower, bloom] of garden.flowers.entries()) {
				const [x, y] = place(garden, bloom);
				if (garden.growing || garden.drunk.has(flower) || !this.visible([x, y]))
					continue;
				const far = this.near(x, y);
				if (!best || far < best.far) best = { garden, flower, far };
			}
			for (const perch of garden.perches) {
				const [x, y] = place(garden, perch);
				if (this.visible([x, y - 40]) && this.visible([x, y]))
					seats.push({ garden, perch, far: this.near(x, y) });
			}
		}
		if (best) return this.drink(best.garden, best.flower);
		if (gardens.some((g) => g.growing)) return this.hover(0.4);
		// Not the seat it just left, if there is another.
		const others = seats.filter(({ far }) => far > 70);
		const seat = (others.length ? others : seats)[
			Math.floor(Math.random() * (others.length || seats.length))
		];
		return seat ? this.sit(seat.garden, seat.perch) : this.hover(1.2);
	}

	private goHome(garden: Garden): Act {
		const [from, to] = this.hatchSpot(garden);
		let t = 1;
		return this.then(
			this.dash(() => {
				const [x, y] = this.hatchSpot(garden)[1];
				return [x + 20 * this.pose.scale, y - 15 * this.pose.scale];
			}),
			(dt) => {
				this.facing = 1;
				this.lean(HOVER, dt * 9);
				this.flap(dt);
				return Math.abs(this.pose.facing - 1) < 0.02;
			},
			((line: Point[]) => (dt: number) => {
				t = Math.max(0, t - dt / (HATCH * 0.8));
				if (t > 0.86) this.flap(dt);
				this.unwind(garden, line, t);
				garden.cherryTo("kept", clamp(1 - t / 0.44));
				if (t > 0) return false;
				setLoose(false);
				// Whatever is left on the page goes back to white from here.
				const { left, top } = garden.box;
				for (const other of allGardens()) {
					const box = other.box;
					other.fade([
						left - box.left + (garden.cherry?.at[0] ?? 0),
						top - box.top + (garden.cherry?.at[1] ?? 0),
					]);
				}
				return true;
			})(this.curl(from, to)),
			() => ![...allGardens()].some((g) => g.busy),
			() => {
				this.end();
				return true;
			},
		);
	}

	/* ---- How it moves ---------------------------------------------------- */

	private go(act: Act) {
		this.act = act;
		this.wake();
	}

	private flap(dt: number) {
		const at = (phase: number) => 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
		const from = at(this.phase);
		this.phase += Math.min(dt, 0.03) * 10.5;
		this.pose.beat = [from, at(this.phase)];
	}

	private lean(to: { pitch: number; nod: number; fan: number }, by: number) {
		const k = clamp(by);
		this.pose.pitch = mix(this.pose.pitch, to.pitch, k);
		this.pose.nod = mix(this.pose.nod, to.nod, k);
		this.pose.fan = mix(this.pose.fan, to.fan, k);
	}

	private turnHead(to: number, dt: number) {
		const gap = to - this.pose.look;
		this.pose.look += Math.sign(gap) * Math.min(Math.abs(gap), dt * 13);
	}

	/* ---- The page around it ----------------------------------------------- */

	private gardensChanged() {
		if (flight !== this) return;
		const gardens = allGardens();
		if (this.pose.sewn === 0 && !this.still) {
			// Its cherry went with the page before anything was sewn, or it is
			// back in it already.
			if (!gardens.size) this.end();
			return;
		}
		const [first] = gardens;
		if (first && first.side !== this.bird.side)
			this.bird = new Bird(first.side);
		if (this.still) return this.settleStill();
		if (this.home && !gardens.has(this.home)) {
			// The page turned on its way home: it stays out.
			this.home = null;
			this.pose.sewn = 1;
			this.go(this.hover(0.5));
			return;
		}
		const lost =
			(this.rest && !gardens.has(this.rest.garden)) ||
			(this.visiting && !gardens.has(this.visiting));
		if (lost || this.away) {
			this.rest = null;
			// The next page's garden is planted a moment after the last one goes.
			this.go(this.away ? () => true : this.hover(0.5));
		}
		this.wake();
	}

	/** Motion off: the garden in colour, the bird on its perch. */
	private settleStill() {
		const gardens = [...allGardens()];
		cancelAnimationFrame(this.frame);
		for (const garden of gardens)
			if (garden.drunk.size < garden.flowers.length) garden.set("dyed");
		const paint = () => {
			this.clear();
			for (const garden of [...allGardens()]) {
				const perch = garden.perches.find((at) =>
					this.visible(place(garden, at)),
				);
				if (!perch) continue;
				const facing = place(garden, perch)[0] < window.innerWidth / 2 ? 1 : -1;
				Object.assign(this.pose, SIT, {
					facing,
					x: 0,
					y: 0,
					sewn: 1,
					beat: null,
				});
				const [fx, fy] = footing(this.pose);
				const [x, y] = place(garden, perch);
				[this.pose.x, this.pose.y] = [x - fx, y - fy];
				if (this.ctx) this.bird.draw(this.ctx, this.pose, this.ratio);
				return;
			}
		};
		this.wake = () => {
			cancelAnimationFrame(this.frame);
			this.frame = requestAnimationFrame(paint);
		};
		this.wake();
	}

	/** Called back into the cherry of this garden. */
	recall(garden: Garden) {
		if (this.still) {
			for (const other of allGardens()) other.set("kept");
			this.end();
			return;
		}
		if (this.home) return;
		this.home = garden;
		// Still being sewn: it turns back as soon as it is whole.
		if (this.pose.sewn < 1) return;
		this.rest = null;
		this.away = false;
		this.go(this.goHome(garden));
	}

	private end() {
		cancelAnimationFrame(this.frame);
		clearTimeout(this.nap);
		for (const stop of this.stop) stop();
		this.canvas.remove();
		flight = null;
		if (isLoose()) setLoose(false);
	}

	private clear() {
		this.ctx?.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
		this.ctx?.clearRect(0, 0, window.innerWidth, window.innerHeight);
	}

	private wake = () => {
		clearTimeout(this.nap);
		if (this.frame) return;
		this.last = 0;
		this.frame = requestAnimationFrame(this.step);
	};

	private step = (now: number) => {
		this.frame = 0;
		const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
		this.last = now;
		this.curious -= dt;
		this.clear();
		for (const garden of allGardens()) garden.advance(dt);
		this.drawTrail(dt);
		const p = this.pointer;
		if (p) p.still += dt;
		if (
			p &&
			this.rest &&
			this.curious < 0 &&
			p.still > 0.9 &&
			p.still < 2 &&
			this.near(p.x, p.y) > 60 &&
			this.near(p.x, p.y) < 230
		)
			this.act = this.greet(p);
		if (this.act(dt)) {
			if (flight !== this) return;
			this.act = this.decide();
		}
		const turn = this.facing - this.pose.facing;
		this.pose.facing += Math.sign(turn) * Math.min(Math.abs(turn), dt * 15);
		if (this.ctx && this.pose.sewn > 0) {
			// Never edge-on: a bird is not a sheet of paper.
			const { facing } = this.pose;
			const seen = Math.abs(facing) < 0.3 ? (facing < 0 ? -0.3 : 0.3) : facing;
			this.bird.draw(this.ctx, { ...this.pose, facing: seen }, this.ratio);
		}
		const busy = [...allGardens()].some((g) => g.busy);
		if (this.sleep > 0 && !busy)
			this.nap = window.setTimeout(this.wake, this.sleep * 1000);
		else this.frame = requestAnimationFrame(this.step);
		this.sleep = 0;
	};

	/** The thread it leaves on the air for a moment. */
	private drawTrail(dt: number) {
		const { ctx, trail } = this;
		for (const point of trail) point.age += dt;
		while (trail.length && trail[0].age > 0.75) trail.shift();
		if (!ctx || trail.length < 3) return;
		ctx.lineCap = "round";
		for (let i = 1; i < trail.length; i++) {
			const [a, b] = [trail[i - 1], trail[i]];
			const left = clamp(1 - b.age / 0.75);
			ctx.strokeStyle = `rgb(15 145 105 / ${0.75 * left})`;
			ctx.lineWidth = mix(0.4, 1.5, left);
			ctx.beginPath();
			ctx.moveTo(a.x, a.y);
			ctx.lineTo(b.x, b.y);
			ctx.stroke();
		}
	}
}

let flight: Flight | null = null;

/** The cherry was pressed: let the bird out, or call it home. */
export function pull(garden: Garden, still: boolean) {
	if (flight) return flight.recall(garden);
	flight = new Flight(garden, still);
	setLoose(true);
}
