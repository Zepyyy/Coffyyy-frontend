import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { deleteBeanById } from "@/db/crud/delete";
import { verdictOption } from "@/lib/verdict";
import { useCrest } from "@/contexts/crest-context";
import { useTheme } from "@/contexts/ThemeContext";
import type { Crest } from "@/lib/crests";
import type { Beans } from "@/types/BeanTypes";
import type { BeanDialInState } from "@/types/BrewTypes";
import { currentDress } from "./packaging/dress";
import { createPouch, drawPouch } from "./packaging/pouch";
import "./packing-table.css";

let renderQueue = Promise.resolve();
// Rendered bags outlive the page, so returning to the Library is instant.
const rendered = new Map<string, string>();

function bagKey(
	coffee: Beans,
	crest: Crest | undefined,
	back: boolean,
	status = "",
) {
	return JSON.stringify([
		// The look and its side, as ThemeProvider dressed the document.
		document.documentElement.dataset.look,
		document.documentElement.className,
		status,
		coffee.status,
		coffee.id,
		coffee.name,
		coffee.brand,
		coffee.origin,
		coffee.region,
		coffee.process,
		coffee.flavors,
		coffee.roastLevel,
		crest,
		back,
	]);
}

function remember(key: string, url: string) {
	rendered.set(key, url);
	if (rendered.size <= 80) return;
	const [oldest, stale] = rendered.entries().next().value!;
	rendered.delete(oldest);
	URL.revokeObjectURL(stale);
}

function bagImage(
	coffee: Beans,
	crest: Crest,
	back: boolean,
	signal: AbortSignal,
	status = "",
) {
	const key = bagKey(coffee, crest, back, status);
	const cached = rendered.get(key);
	if (cached) return Promise.resolve(cached);
	const draw = async () => {
		const { display, text } = currentDress();
		await Promise.all([
			document.fonts.load(`500 60px ${display}`),
			document.fonts.load(`600 15px ${text}`),
		]);
		// Spread startup across frames as the viewport fills with bags.
		await new Promise<void>((done) => requestAnimationFrame(() => done()));
		if (signal.aborted) return;
		// Dense screens get a larger render so the printed lettering stays sharp.
		const scale = window.devicePixelRatio > 1.25 ? 1.6 : 1.15;
		const canvas = document.createElement("canvas");
		canvas.width = Math.round(425 * scale);
		canvas.height = Math.round(455 * scale);
		drawPouch(
			canvas,
			createPouch(coffee, crest, back, status),
			back ? Math.PI + 0.17 : 0.17,
		);
		const blob = await new Promise<Blob | null>((resolve) =>
			canvas.toBlob(resolve, "image/webp", 0.94),
		);
		if (!blob) return;
		const url = URL.createObjectURL(blob);
		remember(key, url);
		return url;
	};
	const job = back ? draw() : renderQueue.then(draw);
	if (!back)
		renderQueue = job.then(
			() => undefined,
			() => undefined,
		);
	return job;
}

/** A bean's bag on its own, front face (the bean page's portrait). */
export function CoffeeBag({
	coffee,
	crest: tried,
}: {
	coffee: Beans;
	/** To try one on that is not saved yet. */
	crest?: Crest;
}) {
	const { look, theme } = useTheme();
	const saved = useCrest(coffee.id);
	const crest = tried ?? saved;
	const [url, setUrl] = useState(() =>
		rendered.get(bagKey(coffee, crest, false)),
	);
	// A new look is a new bag.
	useEffect(() => {
		if (!crest) return;
		const controller = new AbortController();
		void bagImage(coffee, crest, false, controller.signal).then(
			(next) => {
				if (next) setUrl(next);
			},
			() => {
				/* The page still names the bean if the bag can't be drawn. */
			},
		);
		return () => controller.abort();
	}, [coffee, crest, look, theme]);
	return url ? (
		<img
			src={url}
			alt=""
			width="425"
			height="455"
			className="block h-full w-full object-contain"
		/>
	) : null;
}

function PackedBag({
	coffee,
	dialedIn,
}: {
	coffee: Beans;
	dialedIn?: boolean;
}) {
	const { look, theme } = useTheme();
	const crest = useCrest(coffee.id);
	const button = useRef<HTMLButtonElement>(null);
	const lifetime = useRef<AbortController>(null);
	const name = coffee.name || "Unnamed bean";
	const status = [
		verdictOption(coffee.status)?.label,
		coffee.finished ? "Bag empty" : dialedIn ? "Dialed in" : null,
	]
		.filter(Boolean)
		.join(" · ");
	const [front, setFront] = useState(() =>
		rendered.get(bagKey(coffee, crest, false)),
	);
	const [back, setBack] = useState(() =>
		rendered.get(bagKey(coffee, crest, true, status)),
	);
	const [flipped, setFlipped] = useState(false);
	const [pending, setPending] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState(false);

	// A new look is a new bag.
	useEffect(() => {
		if (!crest) return;
		const controller = new AbortController();
		lifetime.current = controller;
		setBack(rendered.get(bagKey(coffee, crest, true, status)));
		const target = button.current;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (!entry.isIntersecting) return;
				observer.disconnect();
				void bagImage(coffee, crest, false, controller.signal).then(
					(url) => {
						if (url) setFront(url);
					},
					() => {
						/* The name remains visible if the image can't be generated. */
					},
				);
			},
			{ rootMargin: "220px" },
		);
		if (target) observer.observe(target);
		return () => {
			controller.abort();
			observer.disconnect();
		};
	}, [coffee, crest, status, look, theme]);

	async function turn() {
		if (!crest || pending || deleting || !lifetime.current) return;
		if (flipped || back) {
			setConfirmDelete(false);
			setDeleteError(false);
			setFlipped(!flipped);
			return;
		}
		const { signal } = lifetime.current;
		setPending(true);
		try {
			const url = await bagImage(coffee, crest, true, signal, status);
			if (signal.aborted) return;
			if (!url) {
				setFlipped(true);
				return;
			}
			const image = new Image();
			image.src = url;
			await image.decode();
			if (signal.aborted) return;
			setBack(url);
			setFlipped(true);
		} catch {
			if (!signal.aborted) setFlipped(true);
		} finally {
			// Also when aborted: the bag may have changed under a turn, and it must
			// still answer the next tap.
			setPending(false);
		}
	}

	async function removeCoffee() {
		if (deleting) return;
		setDeleting(true);
		setDeleteError(false);
		try {
			await deleteBeanById(coffee.id);
		} catch {
			setDeleteError(true);
			setDeleting(false);
		}
	}

	const facts = [
		...(coffee.region ?? []),
		...(coffee.origin ?? []),
		...(coffee.process ?? []),
		...(coffee.flavors ?? []),
	];
	return (
		<li className="pack-table-item">
			<button
				ref={button}
				type="button"
				className="pack-table-bag"
				aria-label={`Turn ${name}`}
				aria-pressed={flipped}
				aria-busy={pending}
				onClick={turn}
			>
				<span className="pack-table-rotation" data-flipped={flipped}>
					<span className="pack-table-face">
						{front ? (
							<img src={front} alt="" width="425" height="455" />
						) : (
							<span>{name}</span>
						)}
					</span>
					<span className="pack-table-face pack-table-reverse">
						{back ? (
							<img src={back} alt="" width="425" height="455" />
						) : (
							<span>{name}</span>
						)}
					</span>
				</span>
			</button>
			{/* Space under every counter is reserved, so turning a bag moves nothing. */}
			<div className="pack-table-details">
				{flipped && (
					<div className="pack-table-revealed">
						{/* The back of the bag prints these; keep them for assistive tech. */}
						<p className="sr-only">
							{[...facts, status].filter(Boolean).join(", ")}
						</p>
						<div className="pack-table-actions">
							{confirmDelete ? (
								<>
									<button
										type="button"
										onClick={() => setConfirmDelete(false)}
										disabled={deleting}
									>
										Cancel
									</button>
									<button
										type="button"
										onClick={removeCoffee}
										disabled={deleting}
									>
										Confirm delete<span className="sr-only"> {name}</span>
									</button>
								</>
							) : (
								<>
									<Link to={`/beans/${coffee.id}`}>
										Details<span className="sr-only"> of {name}</span>
									</Link>
									<Link to={`/beans/${coffee.id}/edit`}>
										Edit<span className="sr-only"> {name}</span>
									</Link>
									<button type="button" onClick={() => setConfirmDelete(true)}>
										Delete<span className="sr-only"> {name}</span>
									</button>
								</>
							)}
						</div>
						{deleteError && <p role="alert">Could not delete this coffee.</p>}
					</div>
				)}
			</div>
		</li>
	);
}

export default function PackingTable({
	label,
	beans,
	dialInByBean,
	small = false,
}: {
	label: string;
	beans: Beans[];
	/** Bags to keep, not to choose from. */
	small?: boolean;
	dialInByBean: Map<number, BeanDialInState>;
}) {
	return (
		<div className="pack-table-study" data-grain-quiet>
			<ul
				className="pack-table-surface"
				data-small={small || undefined}
				aria-label={label}
			>
				{beans.map((coffee) => (
					<PackedBag
						key={coffee.id}
						coffee={coffee}
						dialedIn={dialInByBean.get(coffee.id)?.isDialedIn}
					/>
				))}
			</ul>
		</div>
	);
}
