import { ratingInk } from "@/lib/ratingInk";

/** What the shades of a rating square mean. */
export default function RatingKey({ unrated }: { unrated?: string }) {
	return (
		<p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft">
			<span className="flex items-center gap-2">
				1★
				<span className="flex gap-0.5" aria-hidden>
					{[1, 2, 3, 4, 5].map((rating) => (
						<span
							key={rating}
							className="size-3.5 border border-line-strong"
							style={{ background: ratingInk(rating) }}
						/>
					))}
				</span>
				5★
			</span>
			{unrated && (
				<span className="flex items-center gap-2">
					<span className="size-3.5 border border-line-strong" aria-hidden />
					{unrated}
				</span>
			)}
		</p>
	);
}
