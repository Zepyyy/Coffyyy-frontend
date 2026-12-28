/**
 * One espresso from the moment the pump starts until it is saved. Kept in
 * localStorage so a locked phone or a closed app doesn't lose the shot.
 */
import { flowFromPace, SHOT_TARGET, shotPace } from "@/lib/espresso";
import { parseExtractionTime } from "@/lib/utils";
import type { BrewSessionIdentity } from "@/types/BrewTypes";
import type { BrewLogForm } from "./brewForm";

export type ShotResult = {
	/** What the scale says; null until it is read. */
	yield: number | null;
	/** Seconds as typed or timed; empty = not timed. */
	seconds: string;
	/** null = not answered, so the clock may; "" = answered with none. */
	flow: string | null;
	notes: string;
};

export type ShotSession = {
	identity: BrewSessionIdentity;
	entryKey: string;
	/** The plan. `brewWeight` is the yield to stop at, not what came out. */
	form: BrewLogForm & { machineId: number; beanId: number };
	bean: string;
	brewer: string;
	openedAt: number;
	/** When the pump started; null for a shot pulled without the timer. */
	startedAt: number | null;
	/** null while the shot is running. */
	result: ShotResult | null;
};

const STORAGE_KEY = "coffyyy.open-shot.v1";
const MAX_AGE_MS = 12 * 60 * 60 * 1000;
/** Past this, nobody was watching the clock. */
export const FORGOTTEN_SECONDS = 120;

const isText = (value: unknown): value is string => typeof value === "string";
const isNumber = (value: unknown): value is number =>
	typeof value === "number" && Number.isFinite(value);

function isResult(value: unknown): value is ShotResult {
	const r = value as ShotResult | null;
	return (
		r != null &&
		typeof r === "object" &&
		(r.yield === null || isNumber(r.yield)) &&
		isText(r.seconds) &&
		(r.flow === null || isText(r.flow)) &&
		isText(r.notes)
	);
}

/** A stored session, or null when it is broken or abandoned long ago. */
export function parseShotSession(
	raw: string | null,
	now: number,
): ShotSession | null {
	try {
		const s = JSON.parse(raw ?? "null") as ShotSession | null;
		if (
			!s?.identity?.attemptId ||
			!s.identity.beanLocalId ||
			!s.identity.machineLocalId ||
			!isText(s.entryKey) ||
			!isText(s.bean) ||
			!isText(s.brewer) ||
			!isNumber(s.form?.beanId) ||
			!isNumber(s.form.machineId) ||
			!isNumber(s.form.grindSize) ||
			!isNumber(s.form.beanWeight) ||
			!isNumber(s.form.brewWeight) ||
			!isNumber(s.openedAt) ||
			!(s.startedAt === null || isNumber(s.startedAt)) ||
			!(s.result === null || isResult(s.result)) ||
			// Neither running nor finished: nothing to come back to.
			(s.startedAt === null && s.result === null)
		)
			return null;
		// What someone measured stays until they save or cancel it.
		const measured =
			s.result != null &&
			(s.result.yield != null || s.result.seconds.trim() !== "");
		return !measured && now - s.openedAt > MAX_AGE_MS ? null : s;
	} catch {
		return null;
	}
}

export function readShotSession(): ShotSession | null {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		const session = parseShotSession(raw, Date.now());
		if (raw && !session) localStorage.removeItem(STORAGE_KEY);
		return session;
	} catch {
		return null;
	}
}

export function storeShotSession(session: ShotSession | null) {
	try {
		if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
		else localStorage.removeItem(STORAGE_KEY);
	} catch {
		// The shot still works for as long as this page stays open.
	}
}

const emptyResult = (seconds = ""): ShotResult => ({
	yield: null,
	seconds,
	flow: null,
	notes: "",
});

/** Opens a shot: running from `now`, or straight to its result. */
export function openShot(
	plan: Omit<ShotSession, "openedAt" | "startedAt" | "result">,
	timed: boolean,
	now: number,
): ShotSession {
	return {
		...plan,
		openedAt: now,
		startedAt: timed ? now : null,
		result: timed ? null : emptyResult(),
	};
}

export function shotElapsed(
	session: Pick<ShotSession, "startedAt">,
	now: number,
): number {
	if (session.startedAt == null) return 0;
	return Math.max(0, Math.floor((now - session.startedAt) / 1000));
}

/** Stops the clock. A forgotten timer measured nothing, so it leaves no time. */
export function stopShot(session: ShotSession, now: number): ShotSession {
	const seconds = shotElapsed(session, now);
	return {
		...session,
		result: emptyResult(
			seconds > 0 && seconds < FORGOTTEN_SECONDS ? String(seconds) : "",
		),
	};
}

export type ShotReading = "early" | "ready" | "long" | "forgotten";

/** Where a running shot stands against the target time. */
export function shotReading(seconds: number): ShotReading {
	if (seconds >= FORGOTTEN_SECONDS) return "forgotten";
	if (seconds < SHOT_TARGET.min) return "early";
	return seconds <= SHOT_TARGET.max ? "ready" : "long";
}

/** Typed seconds; a decimal comma counts, null when blank or unreadable. */
export function resultSeconds(result: ShotResult): number | null {
	const seconds = parseExtractionTime(result.seconds.replace(",", "."));
	return seconds != null && seconds > 0 ? seconds : null;
}

/** The flow answer: the person's when given, else what the clock shows. */
export function shotFlow(session: ShotSession): {
	value: string;
	fromTime: boolean;
} {
	const { result, form } = session;
	if (!result) return { value: "", fromTime: false };
	if (result.flow != null) return { value: result.flow, fromTime: false };
	const flow = flowFromPace(
		shotPace(resultSeconds(result), form.beanWeight, result.yield),
	);
	return { value: flow ?? "", fromTime: flow != null };
}

/** What still keeps a result from being saved, in words; null when ready. */
export function resultMissing(result: ShotResult): string | null {
	if (result.yield == null || result.yield <= 0)
		return "Enter the weight in the cup to save.";
	if (result.seconds.trim() && resultSeconds(result) == null)
		return "Write the time in seconds, like 28.";
	return null;
}

/** The brew to save: the plan's settings with what really came out. */
export function shotActuals(
	session: ShotSession,
): (BrewLogForm & { machineId: number }) | null {
	const { result, form } = session;
	if (!result || result.yield == null || resultMissing(result)) return null;
	const seconds = resultSeconds(result);
	return {
		...form,
		brewWeight: result.yield,
		targetRatio: undefined,
		extractionTime: seconds == null ? "" : String(seconds),
		flow: shotFlow(session).value,
		notes: result.notes,
	};
}

/** One-tap yields: whole grams around the target. */
export function yieldChoices(target: number): number[] {
	const middle = Math.round(target);
	return [-4, -2, 0, 2, 4].map((offset) => middle + offset);
}
