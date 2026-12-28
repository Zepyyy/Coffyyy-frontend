import PourPreview from "@/components/log/PourPreview";
import ChimeButton from "@/components/log/ChimeButton";
import { usePourChime } from "@/components/log/usePourChime";
import V60Timer from "@/components/log/V60Timer";
import PageTitle from "@/components/layout/PageTitle";
import {
	readSession,
	storeSession,
	type BrewSession,
} from "@/components/log/brewSession";
import { clockTime, pourGuide, V60_STARTER_POURS } from "@/lib/pourSchedule";
import Chip from "@/components/log/Chip";
import { inputClass } from "@/components/log/formStyles";
import ShotPlan from "@/components/log/ShotPlan";
import ShotResultForm from "@/components/log/ShotResultForm";
import ShotTimer from "@/components/log/ShotTimer";
import {
	openShot,
	readShotSession,
	type ShotSession,
	shotActuals,
	stopShot,
	storeShotSession,
} from "@/components/log/shotSession";
import { ChevronDown, Plus, RotateCcw, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
	createSearchParams,
	Link,
	useLocation,
	useSearchParams,
} from "react-router";
import { Button } from "@/components/ui/button";
import Notice from "@/components/ui/Notice";
import BeanSelectorCard from "@/components/home/BeanSelectorCard";
import DecimalInput from "@/components/log/DecimalInput";
import Dial from "@/components/log/Dial";
import PourOverRatioInput from "@/components/log/PourOverRatioInput";
import GrindHistoryStrip from "@/components/log/GrindHistoryStrip";
import PickCard from "@/components/log/PickCard";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { methodOption } from "@/components/method/methodOption";
import { MethodStamp, MethodTag } from "@/components/method/MethodMarks";
import {
	readBrewSelection,
	rememberBrewSelection,
} from "@/components/log/brewSelection";
import RecipeChips from "@/components/log/RecipeChips";
import SavedBrew from "@/components/log/SavedBrew";
import { addBrew, restoreBrewSession, saveBrewSession } from "@/lib/data";
import { randomId } from "@/lib/randomId";
import {
	useBrewFormStart,
	useBrewSetupHistory,
	useGrindSettingsForBean,
	useShotAdvice,
} from "@/hooks/api/useBrews";
import { useAllBeans } from "@/hooks/api/useBeans";
import { useAllMachines } from "@/hooks/api/useMachines";
import { useRecipesForMethod } from "@/hooks/api/useRecipes";
import { useRepeatSource } from "@/hooks/api/useRepeatSource";
import { recipeLine } from "@/lib/brewFormat";
import {
	BREW_METHODS,
	type BrewMethod,
	formatRatio,
	isBrewMethod,
	methodConfig,
	ratioValue as measureRatio,
} from "@/lib/brewMethods";
import {
	type BrewLogForm,
	brewWeightForRatio,
	dialsFromBrew,
	dialsFromRecipe,
	methodDefaults,
	recipeFitsBean,
	repeatNotices,
	repeatStart,
	toNewBrew,
	withDose,
} from "@/components/log/brewForm";
import {
	cn,
	formatExtractionTime,
	formatRelativeDay,
	idParam,
	parseExtractionTime,
	relativeDayInText,
} from "@/lib/utils";
import type { Brews } from "@/types/BrewTypes";
import type { Recipes } from "@/types/RecipeTypes";

const METHOD_OPTIONS = BREW_METHODS.map((value) => methodOption(value));
const INITIAL: BrewLogForm = {
	beanId: undefined,
	machineId: undefined,
	recipeId: undefined,
	...methodDefaults("espresso"),
};

const capitalize = (text: string) =>
	text.charAt(0).toUpperCase() + text.slice(1);

function RecipeSegment({
	label,
	value,
	muted,
}: {
	label: string;
	value: string;
	muted?: boolean;
}) {
	return (
		<span className="inline-flex items-baseline gap-1.5">
			<span className="font-data text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
				{label}
			</span>
			<span
				className={cn(
					"font-data text-sm font-semibold",
					muted ? "text-muted-foreground/50" : "text-foreground",
				)}
			>
				{value}
			</span>
		</span>
	);
}

export default function BrewLog() {
	const [form, setForm] = useState<BrewLogForm>(INITIAL);
	const [method, setMethod] = useState<BrewMethod>("espresso");
	const [entryPreference] = useState(readBrewSelection);
	const chime = usePourChime();
	const [session, setSession] = useState(readSession);
	const [shot, setShot] = useState(readShotSession);
	const [starterKey, setStarterKey] = useState<string | null>(null);
	const savingLock = useRef(false);
	function updateSession(next: BrewSession | null) {
		storeSession(next);
		setSession(next);
	}
	function updateShot(next: ShotSession | null) {
		storeShotSession(next);
		setShot(next);
	}
	const brewing = session ?? shot;
	const [isSaving, setIsSaving] = useState(false);
	const [saveError, setSaveError] = useState("");
	const [savedBrew, setSavedBrew] = useState<Brews | null>(null);
	// Asking for the brew form again (the phone nav's +) leaves the saved brew.
	const { key: visit } = useLocation();
	const [lastVisit, setLastVisit] = useState(visit);
	const [beanSearch, setBeanSearch] = useState("");
	const [notesOpen, setNotesOpen] = useState(false);
	const [brewerOpen, setBrewerOpen] = useState(false);
	const [beanOpen, setBeanOpen] = useState(false);
	const brewerToggle = useRef<HTMLButtonElement>(null);
	const beanToggle = useRef<HTMLButtonElement>(null);
	const [prefill, setPrefill] = useState<{
		date: Date;
		overallRating?: number | null;
	} | null>(null);
	const [repeat, setRepeat] = useState<{
		brew: Brews;
		applied: boolean;
	} | null>(null);
	const [notices, setNotices] = useState<string[]>([]);

	const [searchParams] = useSearchParams();

	const beans = useAllBeans();
	const brewers = useAllMachines();
	const compatibleBrewers = brewers.filter(
		(brewer) => brewer.method === method,
	);
	const machine = compatibleBrewers.find(
		(brewer) => brewer.id === form.machineId,
	);
	const config = methodConfig(method);
	const methodLabel =
		METHOD_OPTIONS.find((option) => option.value === method)?.label ??
		config.label;

	const setupHistory = useBrewSetupHistory(form.beanId, method);
	const advice = useShotAdvice(method === "espresso" ? form.beanId : undefined);
	const grindSettings = useGrindSettingsForBean(form.beanId, method);
	const recipes = useRecipesForMethod(
		config.hasRecipes ? method : undefined,
		form.beanId,
	);
	const linkedRecipe = recipes.find((r) => r.id === form.recipeId);

	const beanParam = idParam(searchParams.get("bean"));
	const recipeParam = idParam(searchParams.get("recipe"));
	const rawFromBrew = searchParams.get("fromBrew");
	const fromBrewParam = idParam(rawFromBrew);
	const rawMethod = searchParams.get("method");
	const requestedMethod = isBrewMethod(rawMethod)
		? rawMethod
		: entryPreference.method;
	const brewerParam = idParam(searchParams.get("brewer"));
	const resuming = searchParams.get("resume") === "1";

	const start = useBrewFormStart({
		beanParam,
		recipeParam,
		methodParam: requestedMethod,
		brewerParam,
		preferredBrewers: entryPreference.brewers,
	});
	const source = useRepeatSource(fromBrewParam);
	const sourceLoading = fromBrewParam != null && source === undefined;
	const startKey = `${beanParam}|${recipeParam}|${rawFromBrew}|${rawMethod}|${brewerParam}|${resuming}`;
	const [hydratedStart, setHydratedStart] = useState<string | null>(null);
	// The link asked for something other than the brew still open.
	const pendingExplicitEntry = Boolean(
		brewing &&
			brewing.entryKey !== startKey &&
			(recipeParam ||
				fromBrewParam ||
				(!session &&
					((beanParam && beanParam !== shot?.form.beanId) ||
						(isBrewMethod(rawMethod) && rawMethod !== "espresso")))),
	);
	const machineFromEntry = brewers.find((m) => m.id === brewerParam);
	useEffect(() => {
		if (resuming && machineFromEntry?.localId)
			rememberBrewSelection(machineFromEntry.method, machineFromEntry.localId);
	}, [resuming, machineFromEntry?.method, machineFromEntry?.localId]);
	const setupReady = hydratedStart === startKey;
	if (visit !== lastVisit) {
		setLastVisit(visit);
		if (savedBrew) {
			setSavedBrew(null);
			setHydratedStart(null);
		}
	}
	useEffect(() => {
		if (brewing || sourceLoading || !start || setupReady) return;
		setHydratedStart(startKey);
		appliedPrefill.current = null;
		setPrefill(null);
		setBrewerOpen(false);
		if (source) {
			const rs = repeatStart(source);
			const returning = resuming && start.method === rs.method;
			const beanId = returning ? (start.beanId ?? rs.beanId) : rs.beanId;
			const machineId = returning
				? (start.machineId ?? undefined)
				: rs.machineId;
			const applied = machineId != null;
			setStarterKey(source.brew.starterPours ? `${beanId}:${rs.method}` : null);
			setMethod(rs.method);
			setRepeat({ brew: source.brew, applied });
			setNotices(
				repeatNotices({
					...rs,
					missing: rs.missing.filter((item) =>
						item === "bean" ? beanId == null : !applied,
					),
				}),
			);
			setForm({
				beanId,
				machineId,
				recipeId: recipeFitsBean(rs.recipe, beanId) ? rs.recipe?.id : undefined,
				...rs.dials,
			});
			return;
		}
		setRepeat(null);
		setStarterKey(null);
		setNotices(
			rawFromBrew == null
				? []
				: [
						fromBrewParam == null
							? "That repeat link isn't a valid brew."
							: "That brew no longer exists.",
					],
		);

		setMethod(start.method);
		const next: BrewLogForm = {
			beanId: start.beanId ?? undefined,
			machineId: start.machineId ?? undefined,
			recipeId: start.recipe?.id,
			...methodDefaults(start.method),
		};
		setForm(
			start.recipe
				? { ...next, ...dialsFromRecipe(start.recipe, next, start.method) }
				: next,
		);
	}, [
		start,
		source,
		sourceLoading,
		brewing,
		setupReady,
		startKey,
		rawFromBrew,
		fromBrewParam,
		resuming,
	]);

	// Apply history once per setup. Manual V60 edits consume the suggestion too.
	const prefillKey = `${form.beanId}:${method}`;
	const appliedPrefill = useRef<string | null>(null);
	useEffect(() => {
		if (!setupReady || brewing || !form.beanId) return;
		if (method === "espresso") {
			if (advice == null || appliedPrefill.current === prefillKey) return;
			// Wait for the followed recipe: it may leave the grind to the bean.
			if (!repeat && form.recipeId != null && !linkedRecipe) return;
			appliedPrefill.current = prefillKey;
			if (repeat) return;
			const { grind, beanWeight, brewWeight } = advice;
			if (!linkedRecipe)
				setForm((f) => ({ ...f, grindSize: grind, beanWeight, brewWeight }));
			else if (linkedRecipe.grindSize == null)
				setForm((f) => ({ ...f, grindSize: grind }));
			return;
		}
		if (setupHistory?.key !== prefillKey) return;
		if (appliedPrefill.current === prefillKey) return;
		appliedPrefill.current = prefillKey;
		if (repeat) return;
		if (form.recipeId != null && !linkedRecipe) {
			appliedPrefill.current = null;
			return;
		}
		const brew = setupHistory.brew;
		if (method === "pour-over") {
			if (!brew) return;
			setForm((f) =>
				f.beanId === form.beanId &&
				(f.recipeId == null || linkedRecipe?.grindSize == null)
					? {
							...f,
							grindSize: brew.grindSize ?? methodDefaults(method).grindSize,
						}
					: f,
			);
			return;
		}
		if (form.recipeId != null) return;
		if (!brew) {
			setPrefill(null);
			return;
		}
		setForm((f) => ({ ...f, ...dialsFromBrew(brew, method), notes: f.notes }));
		setPrefill({
			date: new Date(brew.date),
			overallRating: brew.overallRating,
		});
	}, [
		setupHistory,
		linkedRecipe,
		prefillKey,
		form.beanId,
		form.recipeId,
		repeat,
		method,
		advice,
		setupReady,
		brewing,
	]);

	function keepManualSetup() {
		if (method === "pour-over") appliedPrefill.current = prefillKey;
	}

	function setField<K extends keyof BrewLogForm>(
		field: K,
		value: BrewLogForm[K],
	) {
		if (
			field === "grindSize" ||
			field === "beanWeight" ||
			field === "brewWeight"
		) {
			keepManualSetup();
		}
		setForm((f) => {
			if (method === "espresso" && field === "beanWeight")
				return withDose(f, value as number);
			const next = { ...f, [field]: value };
			if (method === "pour-over" && field === "beanWeight") {
				const ratio = f.targetRatio ?? measureRatio(f.beanWeight, f.brewWeight);
				if (ratio != null) {
					next.targetRatio = ratio;
					next.brewWeight = brewWeightForRatio(next.beanWeight, ratio);
				}
			}
			if (field === "brewWeight") next.targetRatio = undefined;
			return next;
		});
	}

	function setRatio(value: number) {
		keepManualSetup();
		setForm((f) => ({
			...f,
			brewWeight: brewWeightForRatio(f.beanWeight, value),
			targetRatio: value,
		}));
	}

	function selectMethod(next: BrewMethod) {
		if (next === method) return;
		const remembered = readBrewSelection().brewers?.[next];
		const machineId =
			brewers.find(
				(brewer) =>
					remembered && brewer.localId === remembered && brewer.method === next,
			)?.id ?? start?.brewers[next];
		rememberBrewSelection(next);
		appliedPrefill.current = null;
		setMethod(next);
		setRepeat(null);
		setNotices([]);
		setPrefill(null);
		setBrewerOpen(false);
		setForm((f) => ({
			...f,
			...methodDefaults(next),
			machineId,
			recipeId: undefined,
			notes: f.notes,
		}));
	}

	function selectBrewer(machineId: number) {
		if (!compatibleBrewers.some((brewer) => brewer.id === machineId)) return;
		rememberBrewSelection(
			method,
			compatibleBrewers.find((b) => b.id === machineId)?.localId,
		);
		setForm((f) => ({ ...f, machineId }));
		if (repeat && !repeat.applied) {
			setRepeat({ ...repeat, applied: true });
			setNotices((n) => n.filter((text) => !text.includes("brewer")));
		}
	}

	function selectBean(beanId: number) {
		if (beanId === form.beanId) return;
		appliedPrefill.current = null;
		setPrefill(null);
		// Another bean's shot says nothing about this one.
		if (method === "espresso" && form.beanId != null) setRepeat(null);
		setNotices((items) =>
			items.filter((text) => !text.includes("bean is gone")),
		);
		setForm((f) => {
			const keep = recipeFitsBean(
				recipes.find((r) => r.id === f.recipeId) ?? null,
				beanId,
			);
			return {
				...f,
				...(method === "pour-over" &&
					!repeat &&
					!keep &&
					methodDefaults(method)),
				...(method === "pour-over" &&
					!repeat &&
					keep && {
						grindSize: linkedRecipe?.grindSize ?? config.grind.default,
					}),
				beanId,
				recipeId: keep ? f.recipeId : undefined,
			};
		});
	}

	function pickRecipe(recipe: Recipes | null) {
		setStarterKey(null);
		if (method === "pour-over") {
			keepManualSetup();
			setRepeat(null);
			setForm((f) => {
				const base = { ...methodDefaults(method), grindSize: suggestedGrind };
				return {
					...f,
					...(recipe ? dialsFromRecipe(recipe, base, method) : base),
					recipeId: recipe?.id,
				};
			});
			return;
		}
		if (!recipe) {
			followAdvice();
			return;
		}
		setRepeat(null);
		setForm((f) => ({
			...f,
			recipeId: recipe.id,
			...dialsFromRecipe(
				recipe,
				// A recipe without a grind takes the bean's, not the last recipe's.
				{ ...f, grindSize: advice?.grind ?? f.grindSize },
				method,
			),
		}));
		setPrefill(null);
	}

	/** Set the grinder to what the bean's own shots suggest. */
	function followAdvice() {
		if (!advice) return;
		appliedPrefill.current = prefillKey;
		setRepeat(null);
		setNotices([]);
		setForm((f) => ({
			...f,
			grindSize: advice.grind,
			beanWeight: advice.beanWeight,
			brewWeight: advice.brewWeight,
			recipeId: undefined,
			notes: "",
		}));
	}

	function startFresh() {
		appliedPrefill.current = prefillKey;
		setRepeat(null);
		setStarterKey(null);
		setNotices([]);
		setForm((f) => ({
			...f,
			recipeId: undefined,
			...methodDefaults(config.method),
		}));
		setPrefill(null);
	}

	const starterActive =
		method === "pour-over" &&
		form.recipeId == null &&
		starterKey === prefillKey;
	const past = setupHistory?.key === prefillKey ? setupHistory.brew : null;
	const suggestedGrind = past?.grindSize ?? config.grind.default;
	const grindHint = repeat
		? "From the brew you’re repeating."
		: linkedRecipe?.grindSize != null
			? `Recipe grind · ${linkedRecipe.grindSize}`
			: past?.grindSize != null
				? `${past.overallRating != null ? "Best V60 for this bean · " + past.overallRating + "★" : "Last V60 for this bean"} · grind ${suggestedGrind}`
				: `Starting point · ${config.grind.default}. Adjust for your grinder.`;
	const guide = pourGuide(
		form.brewWeight,
		linkedRecipe?.pours ?? (starterActive ? V60_STARTER_POURS : undefined),
		parseExtractionTime(linkedRecipe?.extractionTime),
	);
	/** Stable references for a brew in progress; null when a row is gone. */
	function brewIdentity() {
		const beanLocalId = selectedBean?.localId;
		const machineLocalId = machine?.localId;
		const recipeLocalId = linkedRecipe?.localId;
		if (
			!beanLocalId ||
			!machineLocalId ||
			(form.recipeId != null && !recipeLocalId)
		) {
			setSaveError(
				"The brew setup is unavailable. Check the bean, brewer and recipe.",
			);
			return null;
		}
		setSaveError("");
		return {
			attemptId: randomId(),
			beanLocalId,
			machineLocalId,
			recipeLocalId,
		};
	}

	function startShot(timed: boolean) {
		if (!setupReady || !form.beanId || !machine) return;
		const identity = brewIdentity();
		if (!identity) return;
		updateShot(
			openShot(
				{
					identity,
					entryKey: startKey,
					form: { ...form, machineId: machine.id, beanId: form.beanId },
					bean: selectedBean?.name ?? "Bean",
					brewer: machine.name,
				},
				timed,
				Date.now(),
			),
		);
		window.scrollTo(0, 0);
	}

	function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		if (!setupReady || !form.beanId || !machine) return;
		if (method === "espresso") startShot(true);
		else if (method === "pour-over") {
			const identity = brewIdentity();
			if (!identity) return;
			keepManualSetup();
			if (chime.enabled) chime.ring();
			updateSession({
				identity,
				useStarter: starterActive,
				entryKey: startKey,
				startedAt: Date.now(),
				form: { ...form, machineId: machine.id, beanId: form.beanId },
				bean: selectedBean?.name ?? "Bean",
				brewer: machine.name,
				...guide,
				recipeName: linkedRecipe?.name,
			});
			window.scrollTo(0, 0);
		} else {
			if (form.extractionTime.trim() && !(timeSeconds && timeSeconds > 0)) {
				setSaveError("Enter the time in seconds, or like 4:00.");
				return;
			}
			void saveBrew(
				{
					...form,
					machineId: machine.id,
					extractionTime: timeSeconds ? String(timeSeconds) : "",
				},
				method,
			);
		}
	}

	async function saveBrew(
		actual: BrewLogForm & { machineId: number },
		brewMethod: Brews["method"],
	) {
		if (savingLock.current) return;
		savingLock.current = true;
		setIsSaving(true);
		setSaveError("");
		try {
			const brew = toNewBrew(
				actual,
				brewMethod,
				// A brew saved later still belongs to the moment it was made.
				new Date(session?.startedAt ?? shot?.openedAt ?? Date.now()),
			);
			if (session?.useStarter) brew.starterPours = true;
			const result = brewing
				? await saveBrewSession(brew, brewing.identity, brewMethod)
				: await addBrew(brew, brewMethod);
			if (result instanceof Error) setSaveError(result.message);
			else {
				const saved =
					typeof result === "number"
						? { ...brew, id: result, method: brewMethod }
						: result;
				setHydratedStart(startKey);
				setMethod(saved.method);
				appliedPrefill.current = `${saved.beanId}:${saved.method}`;
				setForm({
					...actual,
					// Another brew starts from the plan, not from what was poured.
					...(session && {
						beanWeight: session.form.beanWeight,
						brewWeight: session.form.brewWeight,
						targetRatio: session.form.targetRatio,
					}),
					beanId: saved.beanId,
					machineId: saved.machineId,
					recipeId: saved.recipeId,
				});
				rememberBrewSelection(
					saved.method,
					brewing?.identity.machineLocalId ?? machine?.localId,
				);
				setSavedBrew(saved);
				if (session) updateSession(null);
				else updateShot(null);
				setSaveError("");
				window.scrollTo(0, 0);
			}
		} finally {
			savingLock.current = false;
			setIsSaving(false);
		}
	}

	async function cancelSession() {
		if (!brewing || savingLock.current) return;
		savingLock.current = true;
		setIsSaving(true);
		const close = () => (session ? updateSession(null) : updateShot(null));
		try {
			if (pendingExplicitEntry) {
				setHydratedStart(null);
				setStarterKey(null);
				setSaveError("");
				close();
				return;
			}
			const brewMethod = session ? "pour-over" : "espresso";
			const refs = await restoreBrewSession(brewing.identity, brewMethod);
			const restoredKey = `${refs.beanId}:${brewMethod}`;
			appliedPrefill.current = restoredKey;
			setStarterKey(session?.useStarter ? restoredKey : null);
			setHydratedStart(startKey);
			setMethod(brewMethod);
			setForm({ ...brewing.form, ...refs });
			close();
			setSaveError("");
		} catch (error) {
			setSaveError(error instanceof Error ? error.message : String(error));
		} finally {
			savingLock.current = false;
			setIsSaving(false);
		}
	}

	function logAnother() {
		setSavedBrew(null);
		setRepeat(null);
		setNotices([]);
		setPrefill(null);
		if (method === "espresso" && advice) {
			followAdvice();
			return;
		}
		setForm((f) => ({ ...f, extractionTime: "", notes: "" }));
	}

	const setBeanWeight = (value: number) =>
		setField("beanWeight", Number(value.toFixed(1)));
	const doseRange = {
		min: Math.min(config.dose.min, form.beanWeight),
		max: Math.max(config.dose.max, form.beanWeight),
	};
	const waterMin = Math.min(config.brewWeight.min, form.brewWeight);
	const waterMax = Math.max(config.brewWeight.max, form.brewWeight);

	const ratio = formatRatio(form.beanWeight, form.brewWeight);
	const ratioValue = ratio?.slice(2) ?? null;
	const timeSeconds = parseExtractionTime(form.extractionTime);
	const timeExample = formatExtractionTime(
		config.time.presets[1] ?? config.time.presets[0],
	);

	const filteredBeans = useMemo(() => {
		const q = beanSearch.trim().toLowerCase();
		if (!q) return beans;
		return beans.filter((b) =>
			[b.name, b.origin?.join(" ")]
				.filter(Boolean)
				.join(" ")
				.toLowerCase()
				.includes(q),
		);
	}, [beanSearch, beans]);

	const selectedBean = beans.find((b) => b.id === form.beanId);
	const isEmpty = beans.length === 0;
	const addBrewerSearch = createSearchParams({
		brew: "1",
		method,
		...(form.beanId != null && { bean: String(form.beanId) }),
		...(form.recipeId != null && { recipe: String(form.recipeId) }),
		...(repeat && fromBrewParam != null && { fromBrew: String(fromBrewParam) }),
	});
	const showNotes = notesOpen || form.notes.length > 0;

	const repeatNote = repeat?.applied && (
		<p className="font-sans text-xs text-muted-foreground">
			Repeating your brew of {formatRelativeDay(repeat.brew.date)} ·{" "}
			{recipeLine(repeat.brew)}
			{repeat.brew.overallRating != null
				? ` · ${repeat.brew.overallRating}★`
				: ""}
		</p>
	);
	const prefillNote = prefill && (
		<p className="font-sans text-xs text-muted-foreground">
			Started from your last brew of this bean ·{" "}
			{formatRelativeDay(prefill.date)}
			{prefill.overallRating != null ? ` · ${prefill.overallRating}★` : ""}
		</p>
	);

	const startNote =
		method !== "espresso" &&
		(repeatNote || (method !== "pour-over" && prefillNote));
	const startFreshNote = (className: string) =>
		startNote && (
			<div className={className}>
				{startNote}
				<button
					type="button"
					onClick={startFresh}
					className="inline-flex shrink-0 items-center gap-1.5 font-sans text-xs text-muted-foreground transition-colors hover:text-foreground"
				>
					<RotateCcw className="size-3" />
					Start fresh
				</button>
			</div>
		);
	const plan = repeat
		? {
				headline: `Same as ${relativeDayInText(repeat.brew.date)}`,
				reason: `Repeating your shot: ${recipeLine(repeat.brew)}${
					repeat.brew.overallRating != null
						? ` · ${repeat.brew.overallRating}★`
						: ""
				}`,
				grind: repeat.brew.grindSize ?? form.grindSize,
			}
		: linkedRecipe
			? {
					headline: linkedRecipe.name,
					reason:
						linkedRecipe.notes ||
						(formatExtractionTime(linkedRecipe.extractionTime)
							? `Your recipe, made for ${formatExtractionTime(linkedRecipe.extractionTime)}.`
							: "Your recipe."),
					grind: linkedRecipe.grindSize ?? advice?.grind ?? form.grindSize,
				}
			: advice;

	// Never start from placeholder numbers: wait for the plan to land.
	const shotReady =
		plan != null &&
		(form.recipeId == null || linkedRecipe != null) &&
		// A recipe without a grind takes it from the bean's advice.
		(repeat != null || linkedRecipe?.grindSize != null || advice != null) &&
		form.beanWeight > 0;
	const recipeChips = (
		<RecipeChips
			method={method}
			recipes={recipes}
			selectedId={form.recipeId}
			starterActive={starterActive}
			onPick={pickRecipe}
			onStarter={() => {
				if (form.recipeId != null) pickRecipe(null);
				setStarterKey(prefillKey);
			}}
		/>
	);

	if (!setupReady && !brewing && !savedBrew)
		return (
			<p role="status" className="mx-auto max-w-3xl text-sm text-ink-soft">
				Preparing brew…
			</p>
		);
	if (session)
		return (
			<V60Timer
				chime={chime}
				session={session}
				update={updateSession}
				cancel={() => void cancelSession()}
				cancelLabel={
					pendingExplicitEntry
						? fromBrewParam
							? "Cancel and repeat brew"
							: "Cancel and follow Recipe"
						: "Cancel brew"
				}
				save={(actual) => void saveBrew(actual, "pour-over")}
				busy={isSaving}
				error={saveError}
			/>
		);
	if (shot) {
		const cancel = {
			onCancel: () => void cancelSession(),
			cancelLabel: pendingExplicitEntry
				? "Drop this shot and open the other"
				: "Cancel this shot",
			busy: isSaving,
			error: saveError,
		};
		return shot.result ? (
			<ShotResultForm
				key={shot.identity.attemptId}
				session={shot}
				result={shot.result}
				onChange={(result) => updateShot({ ...shot, result })}
				onSave={() => {
					const actual = shotActuals(shot);
					if (actual) void saveBrew(actual, "espresso");
				}}
				{...cancel}
			/>
		) : (
			<ShotTimer
				session={shot}
				onStop={() => {
					updateShot(stopShot(shot, Date.now()));
					window.scrollTo(0, 0);
				}}
				{...cancel}
			/>
		);
	}
	if (savedBrew != null)
		return (
			<SavedBrew
				brew={savedBrew}
				bean={selectedBean}
				advice={savedBrew.method === "espresso" ? advice : null}
				onAnother={logAnother}
			/>
		);

	return (
		<div className="mx-auto w-full">
			<div className="sm:mx-6 grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
				<aside className="lg:sticky lg:top-20 lg:self-start space-y-6 lg:block hidden">
					<PageTitle>
						{method === "pour-over" ? "Pour-over guide" : "Log a brew"}
					</PageTitle>

					{/* Live recipe line — fills in as the brew is dialed */}
					{method !== "espresso" && (
						<div className="relative rounded-xl border border-line bg-paper-raised p-4 pr-14 space-y-2 shadow-card">
							<MethodStamp
								method={method}
								size="sm"
								tilt
								className="absolute -top-2 right-3"
							/>
							<p className="font-data text-[9px] uppercase tracking-[0.16em] text-muted-foreground">
								{linkedRecipe ? `Following ${linkedRecipe.name}` : "The recipe"}
							</p>
							<div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5">
								<RecipeSegment label="grind" value={String(form.grindSize)} />
								<RecipeSegment label="dose" value={`${form.beanWeight}g`} />
								<RecipeSegment
									label={config.brewWeight.label.toLowerCase()}
									value={`${form.brewWeight}g`}
								/>
								<RecipeSegment
									label="ratio"
									value={ratio ?? "—"}
									muted={!ratio}
								/>
								{method !== "pour-over" && (
									<RecipeSegment
										label={config.time.label.toLowerCase()}
										value={
											timeSeconds != null
												? (formatExtractionTime(timeSeconds) ?? "—")
												: "—"
										}
										muted={timeSeconds == null}
									/>
								)}
								{config.heat && (
									<RecipeSegment label="heat" value={form.heat ?? "—"} />
								)}
							</div>
						</div>
					)}

					{startFreshNote("space-y-1.5")}
					{saveError && (
						<p className="font-sans text-xs text-destructive">{saveError}</p>
					)}
				</aside>

				<section
					className={cn(
						"min-w-0 mb-8 sm:border sm:border-line sm:bg-paper-raised sm:p-6 lg:p-8",
						method === "espresso" && "lg:max-w-3xl",
					)}
				>
					<h1 className="mb-2 font-display text-3xl italic tracking-tight lg:hidden">
						{method === "pour-over"
							? "Pour-over guide"
							: `Log a ${method === "espresso" ? "shot" : "brew"}`}
					</h1>
					{/* Mobile: the aside is hidden, so the prefill note travels with the form */}
					{startFreshNote(
						"mb-6 flex items-center justify-between gap-3 lg:hidden",
					)}
					{notices.length > 0 && (
						<div
							role="status"
							className="mb-6 space-y-1 border-l-2 border-crema pl-3"
						>
							{notices.map((text) => (
								<p key={text} className="font-sans text-sm text-foreground">
									{text}
								</p>
							))}
						</div>
					)}
					<form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
						<SegmentedControl
							options={METHOD_OPTIONS}
							value={method}
							onChange={selectMethod}
							ariaLabel="Brew method"
							disabled={!setupReady}
							className="gap-x-2 min-[365px]:gap-x-4 max-[365px]:[&_button]:tracking-normal"
						/>
						<div
							className="grid gap-x-4 gap-y-2 sm:gap-x-8"
							style={{
								gridTemplateColumns:
									machine && selectedBean && !brewerOpen && !beanOpen
										? "repeat(2,minmax(0,1fr))"
										: "minmax(0,1fr)",
							}}
						>
							<section className="space-y-4">
								{machine ? (
									<h2>
										<button
											ref={brewerToggle}
											type="button"
											aria-label={`Change brewer, ${machine.name}, ${methodLabel}`}
											aria-expanded={brewerOpen}
											aria-controls="brewer-picker"
											onClick={() => setBrewerOpen(!brewerOpen)}
											className="group flex min-h-14 w-full items-center justify-between gap-1 border-b border-line pb-2 text-left"
										>
											<span className="min-w-0">
												<span className="eyebrow block">Brewer</span>
												<span className="block truncate font-display text-lg italic sm:text-xl">
													{machine.name}
												</span>
											</span>
											<span className="key-line hidden sm:inline shrink-0 py-2 font-sans text-sm text-ink-soft">
												{brewerOpen ? "Close" : "Change"}
											</span>
											<ChevronDown
												className={cn(
													"size-4 shrink-0 sm:hidden",
													brewerOpen && "rotate-180",
												)}
												aria-hidden
											/>
										</button>
									</h2>
								) : null}
								{setupReady && (!machine || brewerOpen) && (
									<div id="brewer-picker">
										{compatibleBrewers.length === 0 ? (
											<Button asChild variant="ink">
												<Link
													to={{
														pathname: "/log/machine",
														search: addBrewerSearch.toString(),
													}}
												>
													Add Brewer
												</Link>
											</Button>
										) : (
											<div
												role="group"
												aria-label="Choose Brewer"
												className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-5"
											>
												{!machine && (
													<p className="col-span-full font-sans text-sm text-ink-soft">
														Choose Brewer
													</p>
												)}
												{compatibleBrewers.map((machineInfo) => (
													<PickCard
														key={machineInfo.id}
														selected={form.machineId === machineInfo.id}
														name={machineInfo.name}
														onClick={() => {
															selectBrewer(machineInfo.id);
															setBrewerOpen(false);
															requestAnimationFrame(() =>
																brewerToggle.current?.focus(),
															);
														}}
													>
														<MethodTag
															method={machineInfo.method}
															className="mt-1"
														/>
													</PickCard>
												))}
											</div>
										)}
									</div>
								)}
							</section>

							<section className="space-y-4">
								{selectedBean ? (
									<h2>
										<button
											ref={beanToggle}
											type="button"
											aria-label={`Change bean, ${selectedBean.name}`}
											aria-expanded={beanOpen}
											aria-controls="bean-picker"
											onClick={() => setBeanOpen(!beanOpen)}
											className="group flex min-h-14 w-full items-center justify-between gap-1 border-b border-line pb-2 text-left"
										>
											<span className="min-w-0">
												<span className="eyebrow block">Bean</span>
												<span className="block truncate font-display text-lg italic sm:text-xl">
													{selectedBean.name}
												</span>
											</span>
											<span className="key-line hidden sm:inline shrink-0 py-2 font-sans text-sm text-ink-soft">
												{beanOpen ? "Close" : "Change"}
											</span>
											<ChevronDown
												className={cn(
													"size-4 shrink-0 sm:hidden",
													beanOpen && "rotate-180",
												)}
												aria-hidden
											/>
										</button>
									</h2>
								) : (
									<h2 className="font-display text-2xl">Bean</h2>
								)}
								{(!selectedBean || beanOpen) && (
									<div id="bean-picker">
										{isEmpty ? (
											<Notice
												title="No beans yet"
												body="Add a bean first — it takes a minute."
												to="/log/bean"
												action="Add a bean"
											/>
										) : (
											<>
												{beans.length > 8 && (
													<label className="relative block max-w-xs">
														<Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
														<input
															className="h-9 w-full rounded-lg border border-line-strong bg-paper-raised pl-9 pr-3 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60"
															placeholder="Search your beans…"
															value={beanSearch}
															onChange={(e) => setBeanSearch(e.target.value)}
															aria-label="Search beans"
														/>
													</label>
												)}
												<div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-5">
													{filteredBeans.map((beanInfo) => (
														<BeanSelectorCard
															key={beanInfo.id}
															bean={{
																id: beanInfo.id,
																name: beanInfo.name,
																origin: beanInfo.origin,
																dominantNote: beanInfo.dominantNote,
																process: beanInfo.process,
																roastLevel: beanInfo.roastLevel,
																variety: beanInfo.variety,
															}}
															selected={form.beanId === beanInfo.id}
															onClick={() => {
																selectBean(beanInfo.id);
																setBeanOpen(false);
																requestAnimationFrame(() =>
																	beanToggle.current?.focus(),
																);
															}}
														/>
													))}
												</div>
												{!isEmpty && filteredBeans.length === 0 && (
													<p className="font-sans text-sm text-muted-foreground">
														No bean matches “{beanSearch}”.
													</p>
												)}
											</>
										)}
									</div>
								)}
							</section>
						</div>
						{method === "espresso" ? (
							<div className="space-y-3 pt-2">
								{selectedBean && plan && (
									<ShotPlan
										headline={plan.headline}
										reason={plan.reason}
										grind={form.grindSize}
										suggestedGrind={plan.grind}
										dose={form.beanWeight}
										doseRange={doseRange}
										target={form.brewWeight}
										onGrind={(grind) => setField("grindSize", grind)}
										onDose={setBeanWeight}
										onReset={
											plan !== advice && advice ? followAdvice : undefined
										}
										resetLabel={`Use the suggestion: ${advice?.headline.toLowerCase()}`}
									/>
								)}
								{selectedBean &&
									(grindSettings.length > 0 || recipes.length > 0) && (
										<details className="group border-b border-line">
											<summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm text-ink-soft hover:text-foreground [&::-webkit-details-marker]:hidden">
												{recipes.length === 0
													? "What you used before"
													: grindSettings.length === 0
														? "Your recipes"
														: "What you used before, and recipes"}
												<ChevronDown
													className="size-4 shrink-0 group-open:rotate-180"
													aria-hidden
												/>
											</summary>
											<div className="space-y-3 pb-4">
												<GrindHistoryStrip
													settings={grindSettings}
													selectedGrind={form.grindSize}
													onPick={(grind) => setField("grindSize", grind)}
												/>
												{recipes.length > 0 && recipeChips}
											</div>
										</details>
									)}
							</div>
						) : (
							<section className="space-y-4 sm:space-y-6">
								{method === "pour-over" && setupReady && recipeChips}
								{method === "pour-over" && (
									<PourPreview
										guide={guide}
										form={form}
										recipe={linkedRecipe}
										grindHint={grindHint}
									/>
								)}
								{form.beanId && method === "moka" && (
									<GrindHistoryStrip
										settings={grindSettings}
										selectedGrind={form.grindSize}
										onPick={(grindSize) => setField("grindSize", grindSize)}
									/>
								)}
								<div className="space-y-2">
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<p className="font-data text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
											Grind size
										</p>
									</div>
									{method === "pour-over" ? (
										<div className="flex flex-wrap items-center gap-2">
											<DecimalInput
												aria-label="Custom grind size"
												value={form.grindSize}
												onChange={(grind) => setField("grindSize", grind)}
												className="h-11 w-24 border border-line-strong bg-paper-raised px-3 font-data"
											/>
											{[...new Set([22, 23, suggestedGrind])].map((g) => (
												<Chip
													active={g === form.grindSize}
													key={g}
													onClick={() => setField("grindSize", g)}
												>
													{g}
												</Chip>
											))}
											{grindSettings.length > 0 && (
												<details className="w-full">
													<summary className="min-h-11 cursor-pointer py-3 text-sm text-ink-soft">
														Grind history
													</summary>
													<GrindHistoryStrip
														settings={grindSettings}
														selectedGrind={form.grindSize}
														onPick={(g) => setField("grindSize", g)}
													/>
												</details>
											)}
										</div>
									) : (
										<>
											<div className="flex flex-wrap gap-1.5">
												{config.grind.presets.map((lvl) => (
													<button
														key={lvl}
														type="button"
														onClick={() =>
															setField(
																"grindSize",
																form.grindSize === lvl
																	? config.grind.default
																	: lvl,
															)
														}
														className={cn(
															"opt-key min-h-11 min-w-10 flex-1 py-2.5 font-data text-xs font-semibold transition-colors",
															form.grindSize === lvl
																? "text-primary-800 dark:text-primary-200 bg-primary/10"
																: "text-muted-foreground hover:text-foreground",
														)}
														data-active={form.grindSize === lvl}
														aria-pressed={form.grindSize === lvl}
													>
														{lvl}
													</button>
												))}
												<DecimalInput
													className="h-11 w-24 shrink-0 rounded-lg border border-line-strong bg-paper-raised px-3 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60"
													placeholder="Other"
													value={
														config.grind.presets.includes(form.grindSize)
															? null
															: form.grindSize
													}
													onChange={(grind) => setField("grindSize", grind)}
													aria-label="Custom grind size"
												/>
											</div>
											<div className="relative h-px w-full bg-line-strong">
												{Array.from({ length: 25 }, (_, i) => (
													<span
														key={i}
														className="absolute top-0 h-1 w-px bg-line-strong"
														style={{ left: `${(i / 24) * 100}%` }}
													/>
												))}
											</div>
											<div className="w-full flex items-center justify-between font-data text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
												<span>Finer</span>
												<span className="hidden sm:inline">Fine</span>
												<span>Medium</span>
												<span className="hidden sm:inline">Coarse</span>
												<span>Coarser</span>
											</div>
										</>
									)}
								</div>

								<div className="grid grid-cols-[104px_minmax(0,1fr)_104px] items-start gap-x-1 border-y border-line py-5 sm:gap-x-8 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
									<div className="flex flex-col items-center">
										<p className="font-sans text-sm text-foreground">
											Dose · g
										</p>
										<Dial
											value={form.beanWeight}
											onChange={setBeanWeight}
											onEdit={keepManualSetup}
											min={doseRange.min}
											max={doseRange.max}
											label="Dose (ground coffee) dial"
										/>
									</div>
									{ratioValue && (
										<div className="flex min-w-0 select-none flex-col items-center self-center gap-2">
											{method === "pour-over" ? (
												<PourOverRatioInput
													key={prefillKey}
													value={ratioValue}
													onChange={setRatio}
													onEdit={keepManualSetup}
												/>
											) : (
												<div
													className="flex flex-col items-center gap-2"
													aria-live="polite"
													aria-label={`Ratio 1 to ${ratioValue}`}
												>
													<span className="font-data text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
														ratio
													</span>
													<span className="font-display text-xl min-[360px]:text-3xl sm:text-5xl italic font-normal leading-none text-primary-700/90 dark:text-primary-200/90">
														1<span className="mx-1 text-primary/40">:</span>
														{ratioValue}
													</span>
													<div
														key={ratioValue}
														aria-hidden="true"
														className="measure-relation h-px w-12 bg-crema/60"
													/>
												</div>
											)}
										</div>
									)}
									<div className="flex flex-col items-center">
										<p className="font-sans text-sm text-foreground">
											{config.brewWeight.label} · g
										</p>
										<Dial
											value={form.brewWeight}
											onChange={(value) => setField("brewWeight", value)}
											onEdit={keepManualSetup}
											min={waterMin}
											max={waterMax}
											step={1}
											label={`${config.brewWeight.label} dial`}
										/>
									</div>
								</div>

								{config.ratioPresets.length > 0 && (
									<div className="flex flex-wrap justify-center gap-1">
										{config.ratioPresets.map((preset) => {
											const active = ratioValue === String(preset);
											return (
												<Chip
													active={active}
													key={preset}
													onClick={() => setRatio(preset)}
													className="min-h-11 min-w-14 px-3 py-1 text-xs"
													aria-label={`Set ratio 1 to ${preset}`}
												>
													1:{preset}
												</Chip>
											);
										})}
									</div>
								)}
								{method !== "pour-over" && (
									<>
										{" "}
										<div className="grid gap-6 md:grid-cols-2">
											<div className="space-y-2">
												<p className="font-data text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
													{config.time.label}
												</p>
												<div className="flex flex-wrap items-center gap-1.5">
													{config.time.presets.map((t) => {
														const active = timeSeconds === t;
														return (
															<Chip
																active={active}
																key={t}
																onClick={() =>
																	setField("extractionTime", String(t))
																}
															>
																{formatExtractionTime(t)}
															</Chip>
														);
													})}
													<input
														type="text"
														inputMode="decimal"
														className={cn(inputClass, "w-24")}
														placeholder={
															timeExample ? `e.g. ${timeExample}` : ""
														}
														value={form.extractionTime}
														onChange={(e) =>
															setField("extractionTime", e.target.value)
														}
														aria-label={`${config.time.label} in seconds`}
													/>
												</div>
												<p className="font-sans text-xs text-muted-foreground">
													Seconds, or 1:02 — whatever your scale shows.
												</p>
											</div>
											{config.heat && (
												<div className="space-y-2">
													<p className="font-data text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
														Heat
													</p>
													<div className="flex flex-wrap gap-1.5">
														{config.heat.options.map((heat) => (
															<Chip
																active={form.heat === heat}
																key={heat}
																onClick={() => setField("heat", heat)}
															>
																{capitalize(heat)}
															</Chip>
														))}
													</div>
													<p className="font-sans text-xs text-muted-foreground">
														The flame or plate under the pot.
													</p>
												</div>
											)}
										</div>
										{/* Notes: optional, folded away until asked for */}
										{showNotes ? (
											<div className="space-y-2">
												<p className="font-data text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
													Notes
												</p>
												<textarea
													className={cn(inputClass, "min-h-20 w-full resize-y")}
													placeholder="Pours, prep, anything worth remembering."
													value={form.notes}
													onChange={(e) => setField("notes", e.target.value)}
													aria-label="Notes"
												/>
											</div>
										) : (
											<button
												type="button"
												onClick={() => setNotesOpen(true)}
												className="tap tap-key gap-1.5 font-sans text-xs text-ink-soft transition-colors hover:text-foreground sm:min-h-0 sm:min-w-0 sm:border-0 sm:bg-transparent sm:p-0"
											>
												<Plus className="size-3" />
												Add notes
											</button>
										)}
									</>
								)}
							</section>
						)}

						{saveError && (
							<p
								role="alert"
								className="font-sans text-sm text-destructive lg:hidden"
							>
								{saveError}
							</p>
						)}
						<div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-30 flex items-center justify-between gap-3 border-t border-border bg-paper px-3 py-2 sm:bottom-0">
							<div>
								<div className="text-xs text-ink-soft">
									{method === "espresso" ? (
										machine &&
										form.beanId && (
											<button
												type="button"
												onClick={() => startShot(false)}
												disabled={!shotReady}
												className="min-h-11 text-left text-sm underline underline-offset-4 hover:text-foreground disabled:opacity-40"
											>
												Already pulled it
											</button>
										)
									) : method === "pour-over" ? (
										<ChimeButton chime={chime} />
									) : (
										<>
											{methodLabel}
											{machine && ` · ${machine.name}`}
										</>
									)}
								</div>
								{(!machine || !form.beanId) && (
									<p className="font-sans text-xs text-muted-foreground">
										{!machine
											? "Pick a brewer to start."
											: "Pick a bean to start."}
									</p>
								)}
							</div>
							<button
								type="submit"
								disabled={
									!setupReady ||
									!form.beanId ||
									!machine ||
									isSaving ||
									(method === "espresso" && !shotReady) ||
									(method === "pour-over" &&
										form.recipeId != null &&
										!linkedRecipe)
								}
								className="key-frame key-frame-light hover-line h-12 shrink-0 rounded-xl bg-ink px-4 sm:px-8 font-display text-lg italic text-paper shadow-card transition-colors hover:bg-ink/85 disabled:opacity-40 sm:flex-none"
							>
								{method === "pour-over"
									? `Start ${clockTime(guide.duration)}`
									: method === "espresso"
										? "Start the shot"
										: isSaving
											? "Saving…"
											: "Save the brew"}
							</button>
						</div>
					</form>
				</section>
			</div>
		</div>
	);
}
