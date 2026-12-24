import type { CSSProperties } from "react";
import canopy from "@/assets/scenes/canopy.webp";
import rain from "@/assets/scenes/rain.webp";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { PanoramaId } from "./creatures";
import "./panorama.css";

const prints = { canopy, rain };

/** A static print with independent, compositor-animated weather. */
export default function Panorama({
	scene,
	animated,
}: {
	scene: PanoramaId;
	animated?: boolean;
}) {
	const reduced = useReducedMotion();
	const moving = animated ?? !reduced;
	return (
		<div aria-hidden="true" className={`panorama panorama--${scene}`}>
			<img
				src={prints[scene]}
				alt=""
				fetchPriority="high"
				onError={({ currentTarget: image }) => {
					if (!image.src.includes("?retry"))
						image.src = `${prints[scene]}?retry`;
				}}
			/>
			{moving && (
				<div className="weather" key={scene}>
					{Array.from({ length: scene === "rain" ? 64 : 25 }, (_, i) => (
						<i
							key={i}
							style={
								{
									left: `${(i * 73.24 + 3) % 100}%`,
									top: `${(i * 41.73 + 7) % 100}%`,
									animationDelay: `-${(i * 2.71) % 11}s`,
									"--drift": `${scene === "rain" ? 0.6 + (i % 9) * 0.06 : 6 + (i % 7)}s`,
								} as CSSProperties
							}
						/>
					))}
				</div>
			)}
		</div>
	);
}
