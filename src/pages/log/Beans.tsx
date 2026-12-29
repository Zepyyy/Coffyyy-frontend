import { ChevronDown } from "lucide-react";
import PageTitle from "@/components/layout/PageTitle";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import BagPreview from "@/components/log/BagPreview";
import CrestPicker from "@/components/log/CrestPicker";
import MultiChips from "@/components/log/MultiChoiceChips";
import OptionChips from "@/components/log/OptionChips";
import SingleChoiceChips from "@/components/log/SingleChoiceChips";
import {
	beanBotanicValues,
	beanDesignationValues,
	beanDominantNoteValues,
} from "@/lib/api/schema.gen";
import { addBean, editBean } from "@/lib/data";
import {
	useBean,
	useBeanSuggestions,
	useLoadedBeans,
} from "@/hooks/api/useBeans";
import Notice from "@/components/ui/Notice";
import {
	DEFAULT_BOTANICS,
	DEFAULT_DESIGNATIONS,
	DEFAULT_DOMINANT_NOTES,
} from "@/lib/defaults";
import { dayKey } from "@/lib/bags";
import { beanCrests } from "@/lib/crests";
import { countryNames } from "@/lib/origins";
import { inputClass } from "@/components/log/formStyles";
import { validateRequiredFields } from "@/lib/formValidation";
import { cn, idParam, oneOf } from "@/lib/utils";
import type { BeanForm, Beans } from "@/types/BeanTypes";

const INITIAL: BeanForm = {
	name: "",
	brand: "",
	roastLevel: "",
	process: [],
	botanic: "",
	designation: "",
	origin: [],
	region: [],
	roastedOn: "",
	variety: [],
	dominantNote: "",
	flavors: [],
	crest: {},
};

function formFromBean(bean: Beans): BeanForm {
	return {
		name: bean.name,
		brand: bean.brand,
		roastLevel: bean.roastLevel > 0 ? String(bean.roastLevel) : "",
		process: bean.process ?? [],
		botanic: bean.botanic ?? "",
		designation: bean.designation ?? "",
		origin: bean.origin ?? [],
		region: bean.region ?? [],
		// Belongs to the bag, on the bean's page.
		roastedOn: "",
		variety: bean.variety ?? [],
		dominantNote: bean.dominantNote ?? "",
		flavors: bean.flavors ?? [],
		crest: bean.crest ?? {},
	};
}

/** What the form says about the coffee itself, as the journal stores it. */
function coffeeFromForm(form: BeanForm) {
	const roast = Number(form.roastLevel);
	return {
		name: form.name.trim(),
		brand: form.brand,
		process: form.process,
		botanic: oneOf(beanBotanicValues, form.botanic, ""),
		designation: oneOf(beanDesignationValues, form.designation, ""),
		origin: countryNames(form.origin),
		region: form.region,
		variety: form.variety,
		roastLevel: Number.isFinite(roast) && roast > 0 ? roast : -1,
		dominantNote: oneOf(beanDominantNoteValues, form.dominantNote, ""),
		flavors: form.flavors,
		crest: Object.keys(form.crest).length > 0 ? form.crest : undefined,
	};
}

const ROAST_LEVELS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"];
const REQUIRED_FIELDS: Partial<Record<keyof BeanForm, string>> = {
	name: "Bean name is required.",
	flavors: "Pick at least one flavor.",
	process: "Pick at least one process.",
	origin: "Country is required.",
};

function StepHeading({ title, hint }: { title: string; hint: string }) {
	return (
		<div className="flex items-baseline gap-3">
			<h2 className="font-display text-[1.75rem] text-foreground">{title}</h2>
			<span className="hidden font-sans text-xs text-muted-foreground sm:inline">
				{hint}
			</span>
		</div>
	);
}

/** The bean as the form has it. A new one comes after all the others. */
function useDraft(form: BeanForm, bean: Beans | undefined) {
	const beans = useLoadedBeans();
	return useMemo(() => {
		const coffee: Beans = {
			rating: 0,
			status: "",
			finished: false,
			...bean,
			...coffeeFromForm(form),
			id: bean?.id ?? Number.MAX_SAFE_INTEGER,
			name: form.name.trim() || "Bean name",
		};
		const others = beans?.filter(({ id }) => id !== coffee.id);
		return {
			coffee,
			crest: others && beanCrests([...others, coffee]).get(coffee.id),
		};
	}, [form, bean, beans]);
}

/** `/log/bean` adds a bean; `/beans/4/edit` edits that one. */
export default function BeansLog() {
	const { BeanId } = useParams();
	const bean = useBean(idParam(BeanId));
	if (BeanId === undefined) return <BeanLogForm key="new" />;
	if (bean === undefined) return null;
	// Saving would add a second bean instead of changing this one.
	if (bean === null)
		return (
			<Notice
				className="mx-auto max-w-xl"
				title="Bean not found"
				body="It may have been deleted, here or on another device."
				to="/library"
				action="Back to library"
			/>
		);
	return <BeanLogForm key={bean.id} bean={bean} />;
}

function BeanLogForm({ bean }: { bean?: Beans }) {
	const navigate = useNavigate();
	/** As it was when the form opened, to save only what changed here. */
	const [initial] = useState<BeanForm>(() =>
		bean ? formFromBean(bean) : INITIAL,
	);
	const [form, setForm] = useState<BeanForm>(initial);
	const [fieldErrors, setFieldErrors] = useState<
		Partial<Record<keyof BeanForm, string>>
	>({});
	const [status, setStatus] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [savedBeanId, setSavedBeanId] = useState<number | null>(null);
	const [moreOpen, setMoreOpen] = useState(bean != null);

	const suggestions = useBeanSuggestions();
	const { coffee, crest } = useDraft(form, bean);

	// The router looks for `#bag` before the bean has loaded.
	const bag = useRef<HTMLElement>(null);
	const { hash } = useLocation();
	useEffect(() => {
		if (hash === "#bag") bag.current?.scrollIntoView();
	}, [hash]);

	function clearFieldError(field: keyof BeanForm) {
		setFieldErrors((prev) => {
			if (!prev[field]) return prev;
			const next = { ...prev };
			delete next[field];
			return next;
		});
	}

	function setField<K extends keyof BeanForm>(field: K, value: BeanForm[K]) {
		setForm((f) => ({ ...f, [field]: value }));
		clearFieldError(field);
	}

	function toggleItem(
		field: "process" | "origin" | "region" | "variety" | "flavors",
		value: string,
	) {
		setForm((f) => {
			const list = f[field] as string[];
			return {
				...f,
				[field]: list.includes(value)
					? list.filter((v) => v !== value)
					: [...list, value],
			};
		});
		clearFieldError(field);
	}

	const moreFilled = [
		form.roastLevel,
		form.botanic,
		form.designation,
		form.variety.length > 0 ? "x" : "",
	].filter(Boolean).length;

	async function handleSubmit(e: React.FormEvent) {
		e.preventDefault();
		setStatus("");
		const nextErrors = validateRequiredFields(form, REQUIRED_FIELDS);
		if (Object.keys(nextErrors).length > 0) {
			setFieldErrors(nextErrors);
			setStatus("A couple of fields still need you.");
			return;
		}

		setIsSaving(true);
		if (bean) {
			const before = coffeeFromForm(initial);
			const changes = Object.fromEntries(
				Object.entries(coffeeFromForm(form)).filter(
					([field, value]) =>
						JSON.stringify(value) !==
						JSON.stringify(before[field as keyof typeof before]),
				),
			);
			const error = await editBean(changes, bean.id);
			setIsSaving(false);
			if (error) setStatus(error.message);
			else navigate(`/beans/${bean.id}`, { replace: true });
			return;
		}
		const result = await addBean({
			...coffeeFromForm(form),
			rating: 0,
			status: "New",
			finished: false,
			bags: [
				{
					startedAt: new Date().toISOString(),
					...(form.roastedOn && { roastedOn: form.roastedOn }),
				},
			],
		});
		if (result instanceof Error) {
			setStatus(result.message);
		} else {
			setSavedBeanId(result);
		}
		setIsSaving(false);
	}

	// Success: offer the natural next step.
	if (savedBeanId != null) {
		return (
			<div className="mx-auto w-full max-w-3xl">
				<div className="rise space-y-6 rounded-xl border border-line bg-paper-raised p-4 shadow-card sm:p-8">
					<div>
						<p className="font-data text-xs text-muted-foreground">
							Bean saved
						</p>
						<p className="mt-1 font-display text-3xl text-foreground/90">
							{form.name} is in the library.
						</p>
						<p className="mt-2 font-sans text-sm text-muted-foreground">
							You can fill in the rest any time. The fun part is pulling the
							first shot.
						</p>
					</div>
					<div className="flex flex-wrap gap-3">
						<Button asChild variant="ink">
							<Link to={`/log/brew?bean=${savedBeanId}`}>
								Pull the first shot
							</Link>
						</Button>
						<Button asChild variant="outline">
							<Link to="/library">Back to library</Link>
						</Button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="mx-auto w-full">
			<div className="sm:mx-6 grid gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
				{bean && <PageTitle className="lg:hidden">Edit bean</PageTitle>}
				<aside className="space-y-6 lg:sticky lg:top-20 lg:self-start lg:block hidden">
					<PageTitle>{bean ? "Edit bean" : "Add a bean"}</PageTitle>
					<BagPreview coffee={coffee} crest={crest} />
					{!bean && (
						<p className="font-sans text-xs text-muted-foreground">
							This is the bag you're filling in. The details can wait.
						</p>
					)}
					{Object.keys(fieldErrors).length > 0 && (
						<div className="space-y-1">
							{Object.entries(fieldErrors).map(([key, value]) => (
								<p key={key} className="font-sans text-xs text-destructive">
									{value}
								</p>
							))}
						</div>
					)}
				</aside>

				<section className="mb-8 rounded-xl border border-line bg-paper-raised p-4 shadow-card sm:p-6 lg:p-8">
					<form onSubmit={handleSubmit} className="space-y-12">
						<section className="space-y-6">
							<StepHeading title="Identity" hint="What's in the bag?" />
							<div className="space-y-1.5">
								<label
									htmlFor="bean-name"
									className="font-sans text-sm text-foreground"
								>
									Bean name
								</label>
								<input
									id="bean-name"
									className={cn(
										"w-full border bg-background px-3 py-2 font-sans text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 rounded-none",
										fieldErrors.name
											? "border-destructive focus:ring-destructive/40"
											: "border-border focus:ring-dye/40",
									)}
									placeholder="e.g. El Paraiso — Red Berries"
									value={form.name}
									onChange={(e) => setField("name", e.target.value)}
								/>
								{fieldErrors.name && (
									<p className="text-xs text-destructive">{fieldErrors.name}</p>
								)}
							</div>

							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">
									Brand / roaster
								</p>
								<SingleChoiceChips
									options={suggestions.brands}
									selected={form.brand}
									onChange={(v) => setField("brand", v)}
									placeholder="e.g. Onyx Coffee Lab"
								/>
							</div>

							{!bean && (
								<div className="space-y-1.5">
									<label
										htmlFor="bean-roasted-on"
										className="block font-sans text-sm text-foreground"
									>
										Roast date{" "}
										<span className="text-muted-foreground">(optional)</span>
									</label>
									<input
										id="bean-roasted-on"
										type="date"
										max={dayKey(new Date())}
										className={cn(inputClass, "min-h-11")}
										value={form.roastedOn}
										onChange={(e) => setField("roastedOn", e.target.value)}
									/>
								</div>
							)}
						</section>

						<section className="space-y-6">
							<StepHeading
								title="Origin & process"
								hint="Where it grew, how it was handled."
							/>
							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">Country</p>
								<MultiChips
									suggestions={suggestions.origins}
									selected={form.origin}
									onToggle={(v) => toggleItem("origin", v)}
									placeholder="e.g. Ethiopia"
									requiredField={fieldErrors.origin}
								/>
							</div>

							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">
									Region{" "}
									<span className="text-muted-foreground">(optional)</span>
								</p>
								<MultiChips
									suggestions={suggestions.regions}
									selected={form.region}
									onToggle={(v) => toggleItem("region", v)}
									placeholder="e.g. Guji"
								/>
							</div>

							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">Process</p>
								<MultiChips
									suggestions={suggestions.processes}
									selected={form.process}
									onToggle={(v) => toggleItem("process", v)}
									placeholder="e.g. Honey, Washed…"
									requiredField={fieldErrors.process}
								/>
							</div>
						</section>

						<section className="space-y-6">
							<StepHeading title="Flavor" hint="What the bag promises." />
							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">
									Dominant note
								</p>
								<OptionChips
									options={DEFAULT_DOMINANT_NOTES}
									value={form.dominantNote}
									onChange={(v) => setField("dominantNote", v)}
									withDot
								/>
							</div>

							<div className="space-y-1.5">
								<p className="font-sans text-sm text-foreground">Flavors</p>
								<MultiChips
									suggestions={suggestions.flavors}
									selected={form.flavors}
									onToggle={(v) => toggleItem("flavors", v)}
									placeholder="e.g. Blueberry, Dark chocolate…"
									requiredField={fieldErrors.flavors}
								/>
							</div>
						</section>

						<section ref={bag} id="bag" className="scroll-mt-20 space-y-6">
							<StepHeading title="Its bag" hint="So you spot it at a glance." />
							<div className="flex flex-col gap-6 sm:flex-row">
								<div className="mx-auto w-44 shrink-0 sm:mx-0 sm:w-56 lg:hidden">
									<BagPreview coffee={coffee} crest={crest} />
								</div>
								<CrestPicker
									crest={crest}
									chosen={form.crest}
									onChange={(chosen) => setField("crest", chosen)}
								/>
							</div>
						</section>

						{/* More details — optional, collapsed */}
						<section className="border-t border-line pt-6">
							<button
								type="button"
								onClick={() => setMoreOpen((o) => !o)}
								className="flex w-full items-center justify-between gap-3 text-left"
								aria-expanded={moreOpen}
							>
								<span className="flex flex-col gap-x-3 sm:flex-row sm:items-baseline">
									<span className="font-display text-[1.75rem] text-foreground">
										More details
									</span>
									<span className="font-sans text-sm text-muted-foreground">
										Roast, variety, botanic.{" "}
										{moreFilled > 0 ? `${moreFilled} filled` : "All optional."}
									</span>
								</span>
								<ChevronDown
									className={cn(
										"size-4 shrink-0 text-muted-foreground transition-transform",
										moreOpen && "rotate-180",
									)}
									aria-hidden
								/>
							</button>

							{moreOpen && (
								<div className="mt-8 space-y-6">
									<div className="space-y-1.5">
										<p className="font-sans text-sm text-foreground">
											Roast level
										</p>
										<div className="flex flex-wrap gap-1.5">
											{ROAST_LEVELS.map((lvl) => (
												<button
													key={lvl}
													type="button"
													onClick={() =>
														setField(
															"roastLevel",
															form.roastLevel === lvl ? "" : lvl,
														)
													}
													className={cn(
														"opt-key min-w-10 flex-1 py-2.5 font-data text-xs font-semibold transition-colors",
														form.roastLevel === lvl
															? "text-dye-deep bg-dye/10"
															: "text-muted-foreground hover:text-foreground",
													)}
													data-active={form.roastLevel === lvl}
												>
													{lvl}
												</button>
											))}
										</div>
										<div
											className="h-1 w-full border border-line"
											style={{
												background:
													"linear-gradient(to right, var(--paper-raised), var(--ink))",
											}}
										/>
										<div className="flex justify-between">
											<span className="font-data text-xs text-muted-foreground">
												Light
											</span>
											<span className="font-data text-xs text-muted-foreground">
												Dark
											</span>
										</div>
									</div>

									<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
										<div className="space-y-1.5">
											<p className="font-sans text-sm text-foreground">
												Botanic
											</p>
											<OptionChips
												options={DEFAULT_BOTANICS}
												value={form.botanic}
												onChange={(v) => setField("botanic", v)}
												unknown="?"
											/>
										</div>
										<div className="space-y-1.5">
											<p className="font-sans text-sm text-foreground">
												Designation
											</p>
											<OptionChips
												options={DEFAULT_DESIGNATIONS}
												value={form.designation}
												onChange={(v) => setField("designation", v)}
												unknown="?"
											/>
										</div>
									</div>

									<div className="space-y-1.5">
										<p className="font-sans text-sm text-foreground">Variety</p>
										<MultiChips
											suggestions={suggestions.varieties}
											selected={form.variety}
											onToggle={(v) => toggleItem("variety", v)}
											placeholder="e.g. Gesha, Bourbon…"
										/>
									</div>
								</div>
							)}
						</section>

						<div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
							<p
								role="status"
								className={cn(
									"font-sans",
									status
										? "w-full text-sm text-destructive sm:w-auto"
										: "hidden text-xs text-muted-foreground sm:block",
								)}
							>
								{status || "Name, country, process and one flavor are enough."}
							</p>
							<button
								type="submit"
								disabled={isSaving}
								className="cloth-key h-12 flex-1 px-8 text-lg sm:flex-none"
							>
								{isSaving ? "Saving…" : "Save the bean"}
							</button>
							{bean && (
								<Link
									to={`/beans/${bean.id}`}
									replace
									className="group inline-flex min-h-11 items-center text-[15px] text-ink-soft"
								>
									<span className="word-link">Cancel</span>
								</Link>
							)}
						</div>
					</form>
				</section>
			</div>
		</div>
	);
}
