import Dial from "@/components/log/Dial";
import { Button } from "@/components/ui/button";
import SegmentedControl from "@/components/ui/SegmentedControl";
import Ornament from "@/components/ornament/Ornament";
import { useTheme } from "@/contexts/ThemeContext";
import { LOOKS } from "@/looks/looks";
import { useState } from "react";

const PALETTE: Array<{ name: string; className: string; note: string }> = [
	{ name: "paper", className: "bg-paper", note: "the page" },
	{ name: "paper-raised", className: "bg-paper-raised", note: "panels" },
	{ name: "paper-sunken", className: "bg-paper-sunken", note: "wells" },
	{ name: "line", className: "bg-line", note: "hairlines" },
	{ name: "line-strong", className: "bg-line-strong", note: "field edges" },
	{ name: "dye-tint", className: "bg-dye-tint", note: "chosen" },
	{ name: "cloth", className: "bg-cloth", note: "Home, the timer" },
	{ name: "dye-deep", className: "bg-dye-deep", note: "lines, focus" },
	{ name: "ink", className: "bg-ink", note: "text" },
	{ name: "berry", className: "bg-berry", note: "one tiny accent" },
];

const TYPE_SAMPLES: Array<{ role: string; className: string; sample: string }> =
	[
		{
			role: "Display",
			className: "font-display text-5xl",
			sample: "Good morning.",
		},
		{
			role: "Display, names",
			className: "font-display text-2xl font-semibold",
			sample: "Ethiopia Guji",
		},
		{
			role: "Text",
			className: "font-sans text-base",
			sample: "Go finer and extract longer.",
		},
		{
			role: "Numbers, tabular",
			className: "font-data text-base font-semibold",
			sample: "grind 12, 18 g in, 36 g out, 1:2.0, 28 s",
		},
		{ role: "Label", className: "eyebrow", sample: "The recipe" },
	];

function Section({
	title,
	note,
	children,
}: {
	title: string;
	note?: string;
	children: React.ReactNode;
}) {
	return (
		<section className="space-y-4">
			<div className="flex items-baseline gap-3">
				<h2 className="font-display text-2xl text-foreground/90">{title}</h2>
				{note && <span className="eyebrow">{note}</span>}
			</div>
			{children}
		</section>
	);
}

/** The living styleguide — the design system you can poke. /buttons */
export default function Buttons() {
	const { look } = useTheme();
	const { name, note } = LOOKS.find(({ id }) => id === look) ?? LOOKS[0];
	const [view, setView] = useState<"bean" | "timeline">("bean");

	return (
		<div className="w-full mx-auto max-w-4xl px-6 py-10 space-y-12">
			<div className="rise">
				<h1 className="mt-1 font-display text-4xl text-foreground">
					Design system
				</h1>
				<p className="mt-2 max-w-xl font-sans text-sm text-ink-soft">
					{name}: {note.toLowerCase()}. Every theme fills in the same names;
					change it in Settings and this page changes with it.
				</p>
			</div>

			<Section title="Color" note="semantic tokens, dark mode swaps them in">
				<div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
					{PALETTE.map((c) => (
						<div
							key={c.name}
							className="rounded-xl border border-line bg-paper-raised shadow-card"
						>
							<div className={`h-14 w-full ${c.className}`} />
							<div className="px-2.5 py-2">
								<p className="font-data text-xs font-semibold text-foreground">
									{c.name}
								</p>
								<p className="font-sans text-xs text-ink-faint">{c.note}</p>
							</div>
						</div>
					))}
				</div>
			</Section>

			<Section title="Type">
				<div className="space-y-5 rounded-xl border border-line bg-paper-raised p-6 shadow-card">
					{TYPE_SAMPLES.map((t) => (
						<div key={t.role} className="space-y-1">
							<p className="eyebrow">{t.role}</p>
							<p className={`${t.className} text-foreground`}>{t.sample}</p>
						</div>
					))}
				</div>
			</Section>

			<Section title="Buttons" note="every variant the app uses">
				<div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-paper-raised p-6 shadow-card">
					<Button variant="add">add</Button>
					<Button variant="default">default</Button>
					<Button variant="destructive">destructive</Button>
					<Button variant="ghost">ghost</Button>
					<Button variant="ink">ink</Button>
					<Button variant="outline">outline</Button>
					<Button variant="secondary">secondary</Button>
					<Button variant="subtle-destructive">subtle</Button>
				</div>

				<p className="font-sans text-sm text-ink-soft">
					Filled keys are plain; each theme draws its own fine line on them on
					hover. Quiet keys answer with a drawn underline.
				</p>
			</Section>

			<Section
				title="View switch"
				note="a hairline drawn under the active word"
			>
				<div className="rounded-xl border border-line bg-paper-raised p-6 shadow-card">
					<SegmentedControl
						ariaLabel="Example view switch"
						className="w-fit"
						options={[
							{ value: "bean", label: "By bean" },
							{ value: "timeline", label: "Timeline" },
						]}
						value={view}
						onChange={setView}
					/>
				</div>
			</Section>

			<Section title="Elevation & shape" note="hairlines, square corners">
				<div className="grid gap-4 sm:grid-cols-3">
					<div className="rounded-xl border border-line bg-paper-raised p-5 shadow-card">
						<p className="eyebrow">shadow-card</p>
						<p className="mt-1 font-sans text-sm">Resting card.</p>
					</div>
					<div className="hover-line rounded-xl border border-line bg-paper-raised p-5 shadow-card">
						<p className="eyebrow">hover-line</p>
						<p className="mt-1 font-sans text-sm">Hover me.</p>
					</div>
					<div
						className="rounded-xl traced border border-dye bg-dye-tint p-5"
						data-active="true"
					>
						<p className="eyebrow">selected</p>
						<p className="mt-1 font-sans text-sm">Tint and a traced frame.</p>
					</div>
				</div>
			</Section>

			{look !== "original" && (
				<Section title="Ornament" note="drawn, not an image">
					<div className="grid gap-4 sm:grid-cols-2">
						<div className="relative h-52 border border-line">
							<Ornament piece="sprig" replay />
						</div>
						<div className="on-cloth relative min-h-44">
							<Ornament piece="posy" ground="cloth" replay />
						</div>
					</div>
				</Section>
			)}

			<Section title="The dial" note="round because it is a knob">
				<div className="flex flex-wrap items-center justify-around gap-8 rounded-xl border border-line bg-paper-raised p-6 shadow-card">
					<div className="flex flex-col items-center gap-1">
						<p className="font-sans text-sm text-foreground">In — dose</p>
						<Dial value={18} onChange={() => {}} min={5} max={25} />
					</div>
					<div className="flex flex-col items-center gap-1">
						<p className="font-sans text-sm text-foreground">Out — yield</p>
						<Dial value={36} onChange={() => {}} min={10} max={60} />
					</div>
				</div>
			</Section>

			<Section title="Motion" note="rise on load, 45ms stagger">
				<div className="rounded-xl border border-line bg-paper-raised p-6 shadow-card">
					<div className="flex gap-2">
						{[0, 45, 90, 135, 180].map((d) => (
							<div
								key={d}
								className="rise size-10 rounded-lg bg-dye-tint ring-1 ring-dye/30"
								style={{ "--rise-delay": `${d}ms` } as React.CSSProperties}
							/>
						))}
					</div>
					<p className="mt-4 font-sans text-xs text-ink-soft">
						Reload the page to see the choreography. Disabled under
						prefers-reduced-motion.
					</p>
				</div>
			</Section>
		</div>
	);
}
