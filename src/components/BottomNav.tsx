import { Plus } from "lucide-react";
import { NavLink } from "react-router";
import { cn } from "@/lib/utils";

function Tab({ to, label }: { to: string; label: string }) {
	return (
		<NavLink
			to={to}
			className={({ isActive }) =>
				cn(
					"relative flex items-center justify-center text-[13px] font-medium transition-colors",
					isActive ? "text-foreground" : "text-ink-faint",
				)
			}
		>
			{({ isActive }) => (
				<>
					{/* A length of the nav's own hairline, inked. */}
					<span
						className={cn(
							"nav-line absolute inset-x-2 -top-px h-px origin-left bg-dye-deep transition-transform duration-500 ease-soft",
							!isActive && "scale-x-0",
						)}
						aria-hidden
					/>
					{label}
				</>
			)}
		</NavLink>
	);
}

/**
 * Phone navigation: the four surfaces thumb-reachable at the bottom, with
 * the morning's main action, logging a brew, in the middle.
 */
export default function BottomNav() {
	return (
		<nav
			aria-label="Primary"
			className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] sm:hidden"
		>
			<div className="mx-auto grid h-16 max-w-md grid-cols-[1fr_1fr_auto_1fr_1fr] items-stretch pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))]">
				<Tab to="/home" label="Dashboard" />
				<Tab to="/library" label="Library" />
				<div className="flex items-center justify-center px-2">
					<NavLink
						to="/log/brew"
						aria-label="Log a brew"
						className="cloth-key size-13"
					>
						<Plus className="size-5" aria-hidden />
					</NavLink>
				</div>
				<Tab to="/recipes" label="Recipes" />
				<Tab to="/history" label="History" />
			</div>
		</nav>
	);
}
