import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { deleteBeanById } from "@/lib/data";
import type { Beans } from "@/types/BeanTypes";

const actionClass =
	"inline-flex min-h-11 items-center gap-1.5 transition-colors hover:text-foreground";

/** Deletes the bean after a second tap, then goes to the Library. */
export default function DeleteBean({
	bean,
	brewCount,
}: {
	bean: Beans;
	brewCount: number;
}) {
	const navigate = useNavigate();
	const [asking, setAsking] = useState(false);
	const [failed, setFailed] = useState(false);

	async function remove() {
		setFailed(false);
		try {
			await deleteBeanById(bean.id);
			navigate("/library#beans", { replace: true });
		} catch {
			setFailed(true);
		}
	}

	if (!asking)
		return (
			<button
				type="button"
				className={actionClass}
				onClick={() => setAsking(true)}
			>
				<Trash2 className="size-3.5" aria-hidden />
				Delete
			</button>
		);
	return (
		<span className="flex flex-wrap items-center justify-end gap-x-5">
			<span role={failed ? "alert" : undefined} className="text-foreground">
				{failed
					? "Couldn’t delete it. Try again."
					: brewCount > 0
						? `Its ${brewCount === 1 ? "brew stays" : `${brewCount} brews stay`} in History, without a name.`
						: "It has no brews."}
			</span>
			<button
				type="button"
				className={`${actionClass} font-semibold !text-destructive`}
				onClick={remove}
			>
				Delete bean
			</button>
			<button
				type="button"
				className={actionClass}
				onClick={() => setAsking(false)}
			>
				Keep it
			</button>
		</span>
	);
}
