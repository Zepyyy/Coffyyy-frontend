import { Volume2, VolumeX } from "lucide-react";
import type { usePourChime } from "./usePourChime";

export default function ChimeButton({
	chime,
}: {
	chime: ReturnType<typeof usePourChime>;
}) {
	const on = chime.enabled && !chime.blocked;
	const Icon = on ? Volume2 : VolumeX;
	return (
		<button
			type="button"
			className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm text-ink-soft hover:text-ink"
			onClick={chime.toggle}
			aria-pressed={on}
		>
			<Icon className="size-4" aria-hidden />
			{chime.blocked ? "Enable sound" : on ? "Sound on" : "Sound off"}
		</button>
	);
}
