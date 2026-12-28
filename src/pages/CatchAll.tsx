import { useState } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import SteamCup from "@/components/ui/SteamCup";

const EXCUSES = [
	"This page went to get coffee and never came back.",
	"Looks like this page got lost in the roasting process.",
	"404: Beans not found. Have you tried turning it off and on again?",
	"This page is currently steeping. Please try again never.",
	"Grind error. The page you're looking for has been over-extracted.",
	"Your request reached the bottom of the cup. Nothing left.",
];

export function CatchAll() {
	const [excuseIndex, setExcuseIndex] = useState(() =>
		Math.floor(Math.random() * EXCUSES.length),
	);

	function nextExcuse() {
		setExcuseIndex((current) => (current + 1) % EXCUSES.length);
	}

	return (
		<div className="flex flex-col items-center justify-center h-full min-h-[60vh] gap-6 text-center flex-1 mx-auto w-full px-4 py-6 relative max-w-5xl">
			<button
				type="button"
				onClick={nextExcuse}
				className="cursor-pointer select-none"
				aria-label="Click for a new excuse"
				title="Click me"
			>
				<SteamCup className="size-28 text-dye-deep" />
			</button>

			<h1 className="font-display text-6xl text-foreground">Nothing here</h1>

			<p key={excuseIndex} className="text-lg text-muted-foreground max-w-sm">
				{EXCUSES[excuseIndex]}
			</p>

			<Button asChild variant="ink" size="lg" className="mt-2">
				<Link to="/home">Back to the grind</Link>
			</Button>
		</div>
	);
}
