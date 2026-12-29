import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Beans } from "@/types/BeanTypes";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export type Note = Exclude<Beans["dominantNote"], ""> | "default";

export type Swatch = {
	stripe: string;
	text: string;
	secondaryText: string;
};

type TagColor =
	| "teal"
	| "red"
	| "blue"
	| "green"
	| "yellow"
	| "orange"
	| "purple"
	| "pink"
	| "gray";

const tagColors: Record<TagColor, Swatch> = {
	teal: {
		stripe: "thread bg-tag-teal-500",
		text: "text-tag-teal-100",
		secondaryText: "text-tag-teal-100/75",
	},
	red: {
		stripe: "thread bg-tag-red-500",
		text: "text-tag-red-100",
		secondaryText: "text-tag-red-100/75",
	},
	blue: {
		stripe: "thread bg-tag-blue-500",
		text: "text-tag-blue-100",
		secondaryText: "text-tag-blue-100/75",
	},
	green: {
		stripe: "thread bg-tag-green-500",
		text: "text-tag-green-100",
		secondaryText: "text-tag-green-100/75",
	},
	yellow: {
		stripe: "thread bg-tag-yellow-500",
		text: "text-tag-yellow-100",
		secondaryText: "text-tag-yellow-100/75",
	},
	orange: {
		stripe: "thread bg-tag-orange-500",
		text: "text-tag-orange-100",
		secondaryText: "text-tag-orange-100/75",
	},
	purple: {
		stripe: "thread bg-tag-purple-500",
		text: "text-tag-purple-100",
		secondaryText: "text-tag-purple-100/75",
	},
	pink: {
		stripe: "thread bg-tag-pink-500",
		text: "text-tag-teal-100",
		secondaryText: "text-tag-teal-100/75",
	},
	gray: {
		stripe: "thread bg-tag-gray-500",
		text: "text-tag-gray-100",
		secondaryText: "text-tag-gray-100/75",
	},
};

export const colorSwatch: Record<Note, Swatch> = {
	Fruity: tagColors.teal,
	Nutty: tagColors.red,
	Floral: tagColors.blue,
	Green: tagColors.green,
	Roasted: tagColors.yellow,
	Sour: tagColors.orange,
	Spices: tagColors.purple,
	Sweet: tagColors.pink,
	default: tagColors.gray,
};

/** Sort order for brews, latest first. */
export function newestFirst(a: { date: Date }, b: { date: Date }) {
	return +new Date(b.date) - +new Date(a.date);
}

/** Narrows free-form UI input to a contract enum, e.g. the "?" chip to "". */
export function oneOf<T extends string>(
	values: ReadonlyArray<T>,
	value: string | undefined,
	fallback: T,
): T {
	return (values as ReadonlyArray<string>).includes(value as string)
		? (value as T)
		: fallback;
}

export function getColorSwatch(note: string | null | undefined): Swatch {
	return colorSwatch[note as Note] ?? colorSwatch.default;
}
export function clampWeight({
	value,
	min,
	max,
}: {
	value: number;
	min: number;
	max: number;
}) {
	return Math.min(max, Math.max(min, value));
}

/** A typed number; a decimal comma works. Null when it isn't one. */
export function parseDecimal(raw: string): number | null {
	const text = raw.trim().replace(",", ".");
	const value = Number(text);
	return text !== "" && Number.isFinite(value) ? value : null;
}

/**
 * Accepts every extraction-time shape the app has ever stored or a user might
 * type: "28", "28.5", "28s", "0:28", "1:02", "1:02.5", with a decimal comma too.
 * Returns seconds, or null when nothing numeric can be recovered.
 */
export function parseExtractionTime(
	raw: string | null | undefined,
): number | null {
	if (!raw) return null;
	const value = raw.trim().toLowerCase().replace(/s$/, "").replace(",", ".");
	if (!value) return null;

	if (value.includes(":")) {
		const [minutes, seconds] = value.split(":");
		const m = Number(minutes);
		const s = Number(seconds);
		if (!Number.isFinite(m) || !Number.isFinite(s)) return null;
		return m * 60 + s;
	}
	const seconds = Number(value);
	return Number.isFinite(seconds) ? seconds : null;
}

/** "28" -> "28s", "62" -> "1:02". Sub-second precision is kept when present. */
export function formatExtractionTime(
	raw: string | number | null | undefined,
): string | null {
	const seconds = parseExtractionTime(
		typeof raw === "number" ? String(raw) : raw,
	);
	if (seconds == null || Number.isNaN(seconds)) return null;

	// Round first: 59.97 is a minute, not "60.0s".
	const tenths = Math.round(seconds * 10);
	const minutes = Math.floor(tenths / 600);
	const rest = (tenths % 600) / 10;
	if (minutes === 0)
		return `${Number.isInteger(rest) ? rest : rest.toFixed(1)}s`;
	const [whole, fraction] = String(rest).split(".");
	return `${minutes}:${whole.padStart(2, "0")}${fraction ? `.${fraction}` : ""}`;
}

/** "Today", "Yesterday", "Friday", "Sep 25", or "Sep 25, 2025". */
export function formatRelativeDay(date: Date | string | number): string {
	const day = new Date(date);
	day.setHours(0, 0, 0, 0);
	const today = new Date();
	today.setHours(0, 0, 0, 0);
	const diffDays = Math.round((+today - +day) / (24 * 60 * 60 * 1000));
	if (diffDays === 0) return "Today";
	if (diffDays === 1) return "Yesterday";
	if (diffDays < 0 || diffDays > 6) {
		return day.toLocaleDateString(undefined, {
			month: "short",
			day: "numeric",
			...(day.getFullYear() !== today.getFullYear() && { year: "numeric" }),
		});
	}
	return day.toLocaleDateString(undefined, { weekday: "long" });
}

/** The same day inside a sentence: "today", but still "Friday" and "Dec 4". */
export function relativeDayInText(date: Date | string | number): string {
	const day = formatRelativeDay(date);
	return day === "Today" || day === "Yesterday" ? day.toLowerCase() : day;
}

/** "Nov 3, 08:12 AM" */
export const formatMoment = (date: Date) =>
	new Date(date).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});

/** A positive integer URL id, else undefined. */
export function idParam(raw: string | null | undefined): number | undefined {
	const id = Number(raw);
	return raw != null && Number.isInteger(id) && id > 0 ? id : undefined;
}
