/** Small sums on #rrggbb colours, for what is painted on a canvas. */

const channels = (hex: string) =>
	[1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

export function mix(a: string, b: string, t: number) {
	const to = channels(b);
	return `#${channels(a)
		.map((v, i) =>
			Math.round(v + (to[i] - v) * t)
				.toString(16)
				.padStart(2, "0"),
		)
		.join("")}`;
}

export function luminance(hex: string) {
	const [r, g, b] = channels(hex).map((v) => (v / 255) ** 2.2);
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
	const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
	return (light + 0.05) / (dark + 0.05);
}
