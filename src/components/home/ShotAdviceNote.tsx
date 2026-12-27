import { useShotAdvice } from "@/hooks/api/useBrews";

/** What to set for this bean's next espresso, and why. */
export default function ShotAdviceNote({ beanId }: { beanId: number }) {
	const advice = useShotAdvice(beanId);
	// Holds the note's height while it loads, so the panel opens at full size.
	if (!advice) return <div className="h-19" aria-hidden />;
	return (
		<div className="min-w-0">
			<p className="font-display text-2xl italic leading-tight tracking-tight text-foreground">
				{advice.headline}
			</p>
			<p className="mt-1 max-w-prose text-pretty font-sans text-sm text-ink-soft">
				{advice.reason}
			</p>
		</div>
	);
}
