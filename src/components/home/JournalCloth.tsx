import type { ReactNode } from "react";
import Ornament from "@/components/ornament/Ornament";

/**
 * Home's opening piece: the look's own cloth with its ornament on it, made
 * afresh each time you arrive.
 */
export default function JournalCloth({
	animated,
	children,
}: {
	/** undefined follows the device; booleans are an explicit choice. */
	animated?: boolean;
	children: ReactNode;
}) {
	return (
		<section>
			<div className="relative flex flex-col justify-end overflow-hidden on-cloth sm:min-h-80 sm:justify-center lg:min-h-88">
				<span
					className="cover-lines"
					data-still={animated === undefined ? undefined : !animated}
					aria-hidden
				/>
				<Ornament piece="cover" ground="cloth" animated={animated} replay />
				<div className="cover-words relative flex flex-col items-start px-6 pb-8 pt-32 sm:px-12 sm:py-12 lg:px-16">
					{children}
				</div>
			</div>
		</section>
	);
}
