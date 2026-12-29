import { useSyncExternalStore } from "react";
import type { Cherry } from "@/components/ornament/stitches";
import { type Garden, isLoose, watchGardens } from "./garden";
import "./emerald.css";

export type Hanging = { garden: Garden; cherry: Cherry };

/**
 * The place to press on the one emerald cherry. A secret, so nothing announces
 * it: point at the cherry and the end of its thread works loose.
 */
export default function EmeraldCherry({
	garden,
	cherry,
	still,
}: Hanging & { still: boolean }) {
	const loose = useSyncExternalStore(watchGardens, isLoose);
	const [x, y] = cherry.at;
	return (
		<button
			type="button"
			tabIndex={-1}
			aria-hidden
			data-loose={loose}
			className="emerald-cherry"
			style={{ left: x, top: y }}
			onClick={() => {
				// Nothing is loaded for it until someone finds it.
				void import("./flight").then(({ pull }) => pull(garden, still));
			}}
		>
			<svg viewBox="-22 -22 44 44" aria-hidden>
				<path
					pathLength={1}
					d="M4 5 C9 8 9 14 5 14 C1.5 14 2 9.5 6 10 C12 11 11 19 17 18"
				/>
			</svg>
		</button>
	);
}
