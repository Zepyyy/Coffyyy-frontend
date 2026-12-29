import type { Beans } from "@/types/BeanTypes";

/**
 * Bean-level preference, stored in the synced `status` field so it survives
 * push/pull. "New" and "" both mean the bean has no verdict yet.
 */
export type BeanVerdict = "Excellent" | "Good" | "Mid" | "Horrible";

export const VERDICT_OPTIONS: Array<{
	value: BeanVerdict;
	label: string;
	short: string;
	dot: string;
	text: string;
}> = [
	{
		value: "Excellent",
		label: "Love it",
		short: "Love",
		dot: "bg-dye-deep",
		text: "text-dye-deep",
	},
	{
		value: "Good",
		label: "Good",
		short: "Good",
		dot: "bg-dye",
		text: "text-dye-deep",
	},
	{
		value: "Mid",
		label: "Meh",
		short: "Meh",
		dot: "bg-ink-soft/60",
		text: "text-ink-soft",
	},
	{
		value: "Horrible",
		label: "Not for me",
		short: "Avoid",
		dot: "bg-destructive",
		text: "text-destructive",
	},
];

export function verdictOption(
	status: Beans["status"] | string | null | undefined,
) {
	return VERDICT_OPTIONS.find((option) => option.value === status) ?? null;
}

/** Best first. A bean without a verdict still has a chance, so it stands before "Meh". */
const ORDER = ["Excellent", "Good", "", "Mid", "Horrible"];

export function verdictRank(status: Beans["status"] | null | undefined) {
	return ORDER.indexOf(verdictOption(status)?.value ?? "");
}

/** Best verdict first, then by name. */
export function byVerdict(
	a: Pick<Beans, "status" | "name">,
	b: Pick<Beans, "status" | "name">,
) {
	return (
		verdictRank(a.status) - verdictRank(b.status) ||
		a.name.localeCompare(b.name)
	);
}

/** "Meh" and "Not for me": still there, never offered first. */
export const isSetAside = (status: Beans["status"] | null | undefined) =>
	verdictRank(status) > ORDER.indexOf("");
