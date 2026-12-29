import { Link } from "react-router";
import { ratingCell, ratingInk } from "@/lib/ratingInk";
import { cn, formatMoment } from "@/lib/utils";
import type { Beans } from "@/types/BeanTypes";
import type { Brews } from "@/types/BrewTypes";

/** One cup, coloured by its rating. Opens its bean. */
export default function CupSquare({
	brew,
	bean,
}: {
	brew: Brews;
	bean: Beans | undefined;
}) {
	const label = [
		bean?.name ?? "Deleted bean",
		formatMoment(brew.date),
		brew.overallRating == null ? "not rated" : `${brew.overallRating}★`,
	].join(" · ");
	const style = { background: ratingInk(brew.overallRating) };
	return bean ? (
		<Link
			to={`/beans/${bean.id}?method=${brew.method}`}
			className={cn(ratingCell, "transition-colors hover:border-ink")}
			style={style}
			title={label}
			aria-label={label}
		/>
	) : (
		<span
			className={ratingCell}
			style={style}
			title={label}
			role="img"
			aria-label={label}
		/>
	);
}
