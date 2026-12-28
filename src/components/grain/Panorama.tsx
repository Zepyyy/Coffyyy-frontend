import type { CSSProperties } from "react";
import canopy from "@/assets/scenes/canopy.webp";
import canopyPhone from "@/assets/scenes/canopy-phone.webp";
import rain from "@/assets/scenes/rain.webp";
import rainPhone from "@/assets/scenes/rain-phone.webp";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { PanoramaId } from "./creatures";
import "./panorama.css";

const prints = { canopy, rain };
/**
 * What a portrait phone shows of the Home cover: 1080 and 1320 px wide, cut at
 * the cover's object-position (83% and 87%) so the framing stays the same.
 */
const phonePrints = { canopy: canopyPhone, rain: rainPhone };

/** A static print with independent, compositor-animated weather. */
export default function Panorama({
	scene,
	animated,
	cover = false,
}: {
	scene: PanoramaId;
	animated?: boolean;
	/** Home's opening picture, wanted at once. Elsewhere it may stay hidden. */
	cover?: boolean;
}) {
	const reduced = useReducedMotion();
	const moving = animated ?? !reduced;
	return (
		<div aria-hidden="true" className={`panorama panorama--${scene}`}>
			<picture>
				{cover && (
					<source media="(max-width: 440px)" srcSet={phonePrints[scene]} />
				)}
				<img
					src={prints[scene]}
					alt=""
					fetchPriority={cover ? "high" : "auto"}
					loading={cover ? "eager" : "lazy"}
					onError={({ currentTarget: image }) => {
						if (!image.src.includes("?retry"))
							image.src = `${prints[scene]}?retry`;
					}}
				/>
			</picture>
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
