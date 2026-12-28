import { useLayoutEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router";
import { cn } from "@/lib/utils";

/**
 * The header's pages. A length of the header's own hairline is inked under the
 * page you are on, and slides along to the next when you move.
 */
export default function HeaderNav({
	links,
}: {
	links: ReadonlyArray<{ to: string; label: string }>;
}) {
	const { pathname } = useLocation();
	const nav = useRef<HTMLElement>(null);
	const [line, setLine] = useState<{ x: number; w: number } | null>(null);

	useLayoutEffect(() => {
		const element = nav.current;
		if (!element) return;
		const place = () => {
			const active = element.querySelector<HTMLElement>("[aria-current=page]");
			setLine(active ? { x: active.offsetLeft, w: active.offsetWidth } : null);
		};
		place();
		const observer = new ResizeObserver(place);
		observer.observe(element);
		// Labels change width once the real typeface arrives.
		void document.fonts?.ready.then(place);
		return () => observer.disconnect();
	}, [pathname]);

	return (
		<nav
			ref={nav}
			className="relative flex h-full items-center gap-5 lg:gap-8 original:gap-3 original:lg:gap-14"
		>
			{links.map(({ to, label }) => (
				<NavLink
					key={to}
					to={to}
					className={({ isActive }) =>
						cn(
							"inline-flex h-11 items-center whitespace-nowrap text-[15px] font-medium transition-colors original:font-display original:text-xs original:font-normal original:uppercase original:tracking-[0.1em] original:md:text-[17px]",
							isActive
								? "text-foreground"
								: "text-ink-faint hover:text-foreground",
						)
					}
				>
					{label}
				</NavLink>
			))}
			{line && (
				<span
					aria-hidden
					className="nav-line absolute -bottom-px left-0 h-px bg-dye-deep transition-[transform,width] duration-500 ease-soft"
					style={{ transform: `translateX(${line.x}px)`, width: line.w }}
				/>
			)}
		</nav>
	);
}
