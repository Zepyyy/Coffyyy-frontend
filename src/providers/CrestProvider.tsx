import { type ReactNode, useMemo } from "react";
import { CrestContext } from "@/contexts/crest-context";
import { useLoadedBeans } from "@/hooks/api/useBeans";
import { beanCrests } from "@/lib/crests";

/** Crests depend on each other, so they are given out once for all beans. */
export default function CrestProvider({ children }: { children: ReactNode }) {
	const beans = useLoadedBeans();
	const crests = useMemo(() => beans && beanCrests(beans), [beans]);
	return (
		<CrestContext.Provider value={crests}>{children}</CrestContext.Provider>
	);
}
