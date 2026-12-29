import { createContext, useContext } from "react";
import { BLANK_CREST, type Crest } from "@/lib/crests";

/** Every bean's crest by id; undefined while the journal loads. */
export const CrestContext = createContext<Map<number, Crest> | undefined>(
	undefined,
);

/** Undefined while loading; a deleted bean gets the blank one. */
export function useCrest(beanId: number | null | undefined) {
	const crests = useContext(CrestContext);
	return crests && (crests.get(beanId ?? -1) ?? BLANK_CREST);
}
