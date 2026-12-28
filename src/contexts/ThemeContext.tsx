import { createContext, useContext } from "react";
import type { LookId, Side } from "@/looks/looks";

export const ThemeContext = createContext<{
	/** Light or dark side of the look. */
	theme: Side;
	toggleTheme: () => void;
	look: LookId;
	setLook: (look: LookId) => void;
} | null>(null);

export const useTheme = () => {
	const context = useContext(ThemeContext);
	if (!context) {
		throw new Error("useTheme must be used within a ThemeProvider");
	}
	return context;
};
