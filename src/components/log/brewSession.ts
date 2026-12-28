/**
 * One V60 from Start until it is saved. Kept in localStorage so a locked phone
 * or a closed app doesn't lose the brew.
 */
import type { BrewSessionIdentity } from "@/types/BrewTypes";
import type { BrewLogForm } from "./brewForm";

export interface BrewSession {
	identity: BrewSessionIdentity;
	startedAt: number;
	form: BrewLogForm & { machineId: number; beanId: number };
	bean: string;
	brewer: string;
	steps: { atSeconds: number; grams: number }[];
	duration: number;
	recipeName?: string;
	useStarter: boolean;
	entryKey: string;
	actuals?: { seconds: string; water: string; temperature: string };
}

const STORAGE_KEY = "coffyyy.running-v60.v1";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

/** A stored session, or null when it is broken or abandoned long ago. */
export function parseSession(
	raw: string | null,
	now: number,
): BrewSession | null {
	try {
		const s = JSON.parse(raw ?? "null") as BrewSession | null;
		if (
			!s?.identity?.attemptId ||
			!s.identity.beanLocalId ||
			!s.identity.machineLocalId ||
			!s.form?.machineId ||
			!s.form.beanId ||
			!Number.isFinite(s.startedAt) ||
			// Sessions from before countdown guides have none.
			!s.duration
		)
			return null;
		// What someone measured stays until they save or cancel it.
		return !s.actuals && now - s.startedAt > MAX_AGE_MS ? null : s;
	} catch {
		return null;
	}
}

export function readSession(): BrewSession | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const session = parseSession(raw, Date.now());
		if (raw && !session) localStorage.removeItem(STORAGE_KEY);
		return session;
	} catch {
		return null;
	}
}

export function storeSession(session: BrewSession | null) {
	try {
		if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
		else localStorage.removeItem(STORAGE_KEY);
	} catch {
		/* Brewing still works when browser storage is unavailable. */
	}
}
