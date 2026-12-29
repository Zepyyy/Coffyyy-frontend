import { Analytics } from "@vercel/analytics/react";
import { Moon, Sun } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router";
import PageGrain from "./components/grain/PageGrain";
import HeaderNav from "./components/HeaderNav";
import BottomNav from "./components/BottomNav";
import SyncControl from "./components/SyncControl";
import ToolsMenu from "./components/ToolsMenu";
import { useTheme } from "./contexts/ThemeContext";
import { useHistoryScroll } from "./hooks/useHistoryScroll";

const NAV_LINKS = [
	{ to: "/home", label: "Dashboard" },
	{ to: "/library", label: "Library" },
	{ to: "/recipes", label: "Recipes" },
	{ to: "/history", label: "History" },
	{ to: "/stats", label: "Stats" },
];

export default function App() {
	const { theme, toggleTheme } = useTheme();
	const { pathname } = useLocation();
	const journalPage = NAV_LINKS.some(
		({ to }) => pathname === to || pathname === `${to}/`,
	);
	useHistoryScroll();

	return (
		<div className="min-h-svh text-foreground flex flex-col">
			<header className="site-header sticky top-0 z-50 h-[calc(4rem+env(safe-area-inset-top))] border-b border-line bg-paper pt-[env(safe-area-inset-top)]">
				<div className="relative flex h-full w-full items-center justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:grid sm:grid-cols-[1fr_auto_1fr] sm:gap-6 lg:px-8 original:sm:grid-cols-[auto_1fr_auto] original:lg:px-4">
					<div className="hidden h-full sm:flex original:order-2 original:justify-self-end">
						<HeaderNav links={NAV_LINKS} />
					</div>
					<Link
						to="/home"
						className="flex min-h-11 min-w-0 shrink-0 select-none items-center font-display text-[1.75rem] font-semibold leading-none text-foreground sm:text-[2rem] original:order-1 original:font-normal original:italic original:sm:text-[1.83rem]"
						aria-label="Coffyyy — dashboard"
					>
						Coffyyy
					</Link>
					<div className="flex gap-1.5 justify-self-end sm:gap-2 original:order-3">
						<SyncControl />
						<ToolsMenu />
						<button
							type="button"
							onClick={toggleTheme}
							className="flex size-11 items-center justify-center text-ink-faint transition-colors hover:bg-dye-tint hover:text-foreground sm:size-9"
							aria-label="Toggle theme"
						>
							{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
						</button>
					</div>
				</div>
			</header>

			<main className="flex-1 mx-auto w-full min-w-0 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-9 original:pt-6 pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-16 relative">
				{(journalPage || /^\/beans\/[^/]+\/?$/.test(pathname)) && <PageGrain />}
				<Outlet />
			</main>

			<BottomNav />

			<Analytics />
		</div>
	);
}
