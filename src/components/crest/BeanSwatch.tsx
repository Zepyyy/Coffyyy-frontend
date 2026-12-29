import { useCrest } from "@/contexts/crest-context";
import { CLOTHS } from "@/lib/cloths";
import { cn } from "@/lib/utils";

/** A cut of the bean's cloth, beside its name where there is little room. */
export default function BeanSwatch({
	beanId,
	className,
}: {
	beanId: number | null | undefined;
	className?: string;
}) {
	const crest = useCrest(beanId);
	return (
		<span
			className={cn("thread shrink-0", className)}
			style={{ backgroundColor: crest && CLOTHS[crest.cloth] }}
			aria-hidden
		/>
	);
}
