import type { Beans } from "@/types/BeanTypes";

/**
 * Where a bean is from: `origin` holds countries, `region` the places in them.
 * Mirrored in the backend (coffee-countries.ts): both must split alike, or this
 * browser and the cloud would disagree about the same upgraded bean.
 */
const COFFEE_COUNTRIES = [
	"Angola",
	"Australia",
	"Bolivia",
	"Brazil",
	"Burundi",
	"Cameroon",
	"China",
	"Colombia",
	"Congo",
	"Costa Rica",
	"Cuba",
	"DR Congo",
	"Dominican Republic",
	"East Timor",
	"Ecuador",
	"El Salvador",
	"Ethiopia",
	"Guatemala",
	"Haiti",
	"Honduras",
	"India",
	"Indonesia",
	"Ivory Coast",
	"Jamaica",
	"Kenya",
	"Laos",
	"Madagascar",
	"Malawi",
	"Mexico",
	"Myanmar",
	"Nepal",
	"Nicaragua",
	"Panama",
	"Papua New Guinea",
	"Peru",
	"Philippines",
	"Rwanda",
	"Sri Lanka",
	"Taiwan",
	"Tanzania",
	"Thailand",
	"Timor-Leste",
	"Togo",
	"Uganda",
	"United States",
	"Venezuela",
	"Vietnam",
	"Yemen",
	"Zambia",
	"Zimbabwe",
];

const fold = (text: string) =>
	text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.trim()
		.toLowerCase();

const BY_NAME = new Map(COFFEE_COUNTRIES.map((name) => [fold(name), name]));

/** Splits a mixed list. A known country is spelled one way; the rest is region. */
export function splitOrigin(entries: readonly string[]) {
	const origin: string[] = [];
	const region: string[] = [];
	for (const entry of entries) {
		const country =
			typeof entry === "string" ? BY_NAME.get(fold(entry)) : undefined;
		if (!country) region.push(entry);
		else if (!origin.includes(country)) origin.push(country);
	}
	return { origin, region };
}

/** "costa rica" is "Costa Rica"; a country not on the list stays as typed. */
export function countryNames(typed: readonly string[]) {
	return [...new Set(typed.map((name) => BY_NAME.get(fold(name)) ?? name))];
}

type Place = Partial<Pick<Beans, "origin" | "region">>;

/** "Antigua, Guatemala" */
export function placeLabel(bean: Place): string {
	return [...(bean.region ?? []), ...(bean.origin ?? [])].join(", ");
}

/** The one place to name where there is little room. */
export function shortPlace(bean: Place): string | undefined {
	return bean.origin?.[0] ?? bean.region?.[0];
}
