import { useEffect, useState } from "react";
import { ThemeContext } from "@/contexts/ThemeContext";
import { LOOKS, type LookId, readLook, type Side } from "@/looks/looks";

function readSide(): Side {
	try {
		return localStorage.getItem("theme") === "dark" ? "dark" : "light";
	} catch {
		return "light";
	}
}

/** Dresses the document. Runs before React renders, so whatever draws itself
 * from the page's colours finds the new ones. */
function dress(look: LookId, theme: Side) {
	const page = LOOKS.find(({ id }) => id === look)?.page[theme] ?? "#ffffff";
	document.documentElement.dataset.look = look;
	document.documentElement.classList.toggle("dark", theme === "dark");
	document
		.querySelector('meta[name="theme-color"]')
		?.setAttribute("content", page);
	try {
		localStorage.setItem("theme", theme);
		localStorage.setItem("coffyyy:look", look);
		// index.html paints the browser's chrome with this on the next visit.
		localStorage.setItem("coffyyy:page", page);
	} catch {
		// Preferences are optional, even when browser storage is full.
	}
}

export default function ThemeProvider({
	children,
}: {
	children: React.ReactNode;
}) {
	const [theme, setTheme] = useState(readSide);
	const [look, setLookState] = useState(readLook);

	// index.html already did this from the same storage; this is the safety net.
	useEffect(() => dress(readLook(), readSide()), []);

	function toggleTheme() {
		const next = theme === "light" ? "dark" : "light";
		dress(look, next);
		setTheme(next);
	}

	function setLook(next: LookId) {
		dress(next, theme);
		setLookState(next);
	}

	return (
		<ThemeContext.Provider value={{ theme, toggleTheme, look, setLook }}>
			{children}
		</ThemeContext.Provider>
	);
}
