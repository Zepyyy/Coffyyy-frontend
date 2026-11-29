import { useId } from "react";
import type { BrewMethod } from "@/types/BrewTypes";

/**
 * A brewer drawn as an engraving in its method's ink, in millimetres so every
 * brewer shares one scale: an espresso machine stands taller than a coffee
 * bag, a moka pot about half as tall. Light comes from the left, like the
 * bags; the cast shadow is engraved as short strokes on the counter.
 */
const drawings = {
	espresso: { width: 330, height: 412, ground: 400 },
	"pour-over": { width: 190, height: 242, ground: 230 },
	moka: { width: 170, height: 184, ground: 172 },
} as const;

export default function BrewerEngraving({ method }: { method: BrewMethod }) {
	const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
	const { width, height, ground } = drawings[method];
	const ids = {
		side: `s${uid}`,
		dark: `d${uid}`,
		recess: `r${uid}`,
		liquid: `l${uid}`,
	};
	const paper = "var(--paper)";
	const line = {
		fill: paper,
		stroke: "currentColor",
		strokeWidth: 1.25,
		vectorEffect: "non-scaling-stroke" as const,
		strokeLinejoin: "round" as const,
		strokeLinecap: "round" as const,
	};
	const hatch = (id: string) => ({ ...line, fill: `url(#${id})` });

	return (
		<svg
			viewBox={`0 0 ${width} ${height}`}
			className="counter-brewer-object"
			style={{ "--mm-height": height } as React.CSSProperties}
			aria-hidden
		>
			<defs>
				<Hatch id={ids.side} gap={3.4} angle={8} />
				<Hatch id={ids.dark} gap={2.1} angle={-35} />
				<Hatch id={ids.recess} gap={3} angle={45} />
				<Hatch id={ids.liquid} gap={2.2} angle={90} />
			</defs>
			<CastShadow ground={ground} width={width} />
			{method === "espresso" && (
				<g>
					{/* Cup-warmer rail */}
					<path
						d="M40 22H280M40 22V34M160 22V34M280 22V34"
						{...line}
						fill="none"
					/>
					<rect x={26} y={34} width={268} height={12} {...line} />
					{/* Housing, front and shaded side panel */}
					<rect x={30} y={46} width={260} height={344} {...line} />
					<rect x={262} y={46} width={28} height={344} {...hatch(ids.side)} />
					<rect x={40} y={390} width={30} height={10} {...line} />
					<rect x={250} y={390} width={30} height={10} {...line} />
					{/* Pressure gauge, buttons, steam knob */}
					<circle cx={160} cy={98} r={30} {...line} />
					<circle cx={160} cy={98} r={25} {...line} />
					{Array.from({ length: 9 }, (_, i) => {
						const a = ((210 - i * 30) * Math.PI) / 180;
						return (
							<path
								key={i}
								d={`M${160 + Math.cos(a) * 20} ${98 - Math.sin(a) * 20}L${160 + Math.cos(a) * 24} ${98 - Math.sin(a) * 24}`}
								{...line}
							/>
						);
					})}
					<path d="M160 98L174 84" {...line} />
					<circle cx={160} cy={98} r={2.5} {...line} fill="currentColor" />
					<circle cx={86} cy={98} r={8} {...line} />
					<circle cx={112} cy={98} r={8} {...line} />
					<circle cx={226} cy={98} r={13} {...line} />
					<circle cx={226} cy={98} r={5} {...line} />
					{/* Brew bay: a dark recess behind the group and cup */}
					<rect
						x={64}
						y={150}
						width={192}
						height={190}
						{...hatch(ids.recess)}
					/>
					<path d="M120 150H200L194 176H126Z" {...line} />
					<rect x={122} y={176} width={76} height={8} {...line} />
					<path d="M128 184H192L188 203Q160 211 132 203Z" {...line} />
					<path
						d="M131 189L58 205Q47 209 51 215Q55 220 66 216L133 199Z"
						{...line}
					/>
					<path
						d="M131 189L58 205Q47 209 51 215Q55 220 66 216L133 199Z"
						{...hatch(ids.dark)}
					/>
					<rect x={150} y={206} width={6} height={9} {...line} />
					<rect x={164} y={206} width={6} height={9} {...line} />
					{/* Cup on the drip tray */}
					<path
						d="M181 293Q197 294 195 307Q193 318 178 316"
						{...line}
						fill="none"
					/>
					<path d="M138 284H182L178 322Q160 329 142 322Z" {...line} />
					<path d="M142 290H178" {...line} />
					<rect x={70} y={324} width={180} height={12} {...line} />
					{Array.from({ length: 21 }, (_, i) => (
						<path key={i} d={`M${78 + i * 8} 326V334`} {...line} />
					))}
					<rect x={58} y={336} width={204} height={18} {...line} />
					{/* Steam wand */}
					<path
						d="M290 164H299Q306 164 306 172L314 298Q315 308 309 310"
						{...line}
						fill="none"
					/>
					<rect x={136} y={364} width={48} height={8} {...line} />
				</g>
			)}
			{method === "pour-over" && (
				<g>
					{/* Glass server with coffee */}
					<path
						d="M150 132C176 136 176 192 146 200M146 140C164 145 164 184 148 191"
						{...line}
						fill="none"
					/>
					<path
						id={`g${uid}`}
						d="M60 120C40 140 34 175 44 205C50 222 60 228 95 228C130 228 140 222 146 205C156 175 150 140 130 120Z"
						{...line}
					/>
					<clipPath id={`c${uid}`}>
						<use href={`#g${uid}`} />
					</clipPath>
					<g clipPath={`url(#c${uid})`}>
						<rect
							x={30}
							y={180}
							width={130}
							height={50}
							fill={`url(#${ids.liquid})`}
						/>
						<path d="M30 180H160" {...line} />
						<path
							d="M54 146Q47 170 52 196"
							stroke={paper}
							strokeWidth={4}
							fill="none"
						/>
					</g>
					<path d="M54 117L62 123" {...line} />
					{/* Dripper: base disk, collar, cone, handle */}
					<ellipse cx={95} cy={116} rx={52} ry={6} {...line} />
					<path d="M78 108H112L114 114H76Z" {...line} />
					<path
						d="M146 38C172 36 176 62 130 70M144 46C162 46 162 58 136 62"
						{...line}
						fill="none"
					/>
					<path d="M38 24H152L112 108H78Z" {...line} />
					<path d="M120 24H152L112 108H104Z" {...hatch(ids.side)} />
					<ellipse cx={95} cy={24} rx={57} ry={9} {...line} />
					<ellipse cx={95} cy={25} rx={50} ry={6} {...line} />
					{/* Spiral ribs inside the cone */}
					{[-30, -12, 6, 24].map((x) => (
						<path
							key={x}
							d={`M${95 + x} 30.5Q${95 + x + 5} 28 ${95 + x + 10} 30.5`}
							{...line}
							fill="none"
						/>
					))}
				</g>
			)}
			{method === "moka" && (
				<g>
					{/* Bakelite handle */}
					<path
						d="M118 50L146 52Q154 53 152 62L146 104Q144 112 136 108L132 104L138 64L118 62Z"
						{...line}
					/>
					<path
						d="M118 50L146 52Q154 53 152 62L146 104Q144 112 136 108L132 104L138 64L118 62Z"
						{...hatch(ids.dark)}
					/>
					{/* Lid, spout, upper chamber */}
					<rect x={77} y={16} width={16} height={12} rx={3} {...line} />
					<path d="M50 44L66 28H104L120 44Z" {...line} />
					<path d="M50 46L28 36Q30 44 52 58Z" {...line} />
					<path d="M48 44H122L116 92H54Z" {...line} />
					<path d="M104 44H122L116 92H102Z" {...hatch(ids.side)} />
					<path d="M67 44L68 92M85 44V92" {...line} />
					{/* Screw joint */}
					<rect x={51} y={92} width={68} height={10} {...line} />
					{Array.from({ length: 16 }, (_, i) => (
						<path key={i} d={`M${55 + i * 4} 94V100`} {...line} />
					))}
					{/* Boiler with its safety valve */}
					<path d="M54 102H116L128 166H42Z" {...line} />
					<path d="M102 102H116L128 166H108Z" {...hatch(ids.side)} />
					<path d="M68 102L63 166M85 102V166" {...line} />
					<circle cx={75} cy={130} r={4.5} {...line} />
					<rect x={40} y={166} width={90} height={6} {...line} />
				</g>
			)}
		</svg>
	);
}

function Hatch({ id, gap, angle }: { id: string; gap: number; angle: number }) {
	return (
		<pattern
			id={id}
			patternUnits="userSpaceOnUse"
			width={gap}
			height={gap}
			patternTransform={`rotate(${angle})`}
		>
			<rect width={gap} height={gap} fill="var(--paper)" />
			<path d={`M0 0V${gap}`} stroke="currentColor" strokeWidth={1.05} />
		</pattern>
	);
}

/** Short engraved strokes on the counter, falling to the right. */
function CastShadow({ ground, width }: { ground: number; width: number }) {
	const strokes = [
		[0.1, 0.94],
		[0.2, 0.92],
		[0.34, 0.86],
	];
	return (
		<g stroke="currentColor" strokeLinecap="round" opacity={0.55}>
			{strokes.map(([from, to], i) => (
				<path
					key={from}
					d={`M${width * from} ${ground + 3 + i * 3}H${width * to}`}
					strokeWidth={1}
					vectorEffect="non-scaling-stroke"
				/>
			))}
		</g>
	);
}
