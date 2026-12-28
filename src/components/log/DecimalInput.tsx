import { type ComponentProps, useState } from "react";
import { parseDecimal } from "@/lib/utils";

/**
 * A number typed freely: the text stays as typed while the field is open, a
 * decimal comma works, and leaving it half-typed keeps the last good value.
 */
export default function DecimalInput({
	value,
	onChange,
	...props
}: {
	value: number | null;
	onChange: (value: number) => void;
} & Omit<ComponentProps<"input">, "value" | "onChange" | "type">) {
	const [draft, setDraft] = useState<string | null>(null);
	return (
		<input
			{...props}
			type="text"
			inputMode="decimal"
			autoComplete="off"
			value={draft ?? value ?? ""}
			onChange={(event) => {
				setDraft(event.target.value);
				const parsed = parseDecimal(event.target.value);
				if (parsed != null && parsed >= 0) onChange(parsed);
			}}
			onBlur={() => setDraft(null)}
		/>
	);
}
