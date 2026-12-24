import { useEffect } from "react";
import { ThemeContext } from "@/contexts/ThemeContext";

export default function ThemeProvider({
	children,
	theme,
	toggleTheme,
}: {
	children: React.ReactNode;
	theme: string;
	toggleTheme: () => void;
}) {
	useEffect(() => {
		document.documentElement.classList.toggle("dark", theme === "dark");
		try {
			localStorage.setItem("theme", theme);
		} catch {
			// Preferences are optional, even when browser storage is full.
		}
		document
			.querySelector('meta[name="theme-color"]')
			?.setAttribute("content", theme === "dark" ? "#151413" : "#fcfcfb");
	}, [theme]);

	return (
		<ThemeContext.Provider
			value={{
				theme,
				toggleTheme,
			}}
		>
			{children}
		</ThemeContext.Provider>
	);
}
