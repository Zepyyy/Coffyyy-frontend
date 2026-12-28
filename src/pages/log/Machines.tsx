import { type ChangeEvent, useEffect, useRef, useState } from "react";
import PageTitle from "@/components/layout/PageTitle";
import { Link, useNavigate, useSearchParams } from "react-router";

import FieldLabel from "@/components/log/FieldLabel";
import SectionTitle from "@/components/log/SectionTitle";
import SingleChoiceChips from "@/components/log/SingleChoiceChips";
import Notice from "@/components/ui/Notice";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { methodOption } from "@/components/method/methodOption";
import { BREW_METHODS, isBrewMethod } from "@/lib/brewMethods";
import { addMachine, updateMachineById } from "@/lib/data";
import {
	useMachine,
	useMachineBrewCount,
	useMachineSuggestions,
} from "@/hooks/api/useMachines";
import { validateRequiredFields } from "@/lib/formValidation";
import { idParam } from "@/lib/utils";
import type { BrewMethod } from "@/types/BrewTypes";
import type { MachineForm, Machines } from "@/types/MachineTypes";

const INITIAL: MachineForm = {
	name: "",
	brand: "",
	model: "",
	method: "espresso",
	grindRange: "",
	capacity: "",
	purchaseDate: "",
};

const SAVE_MESSAGES = [
	"Brewer logged. Ready to brew.",
	"Saved. Your setup just got sharper.",
	"Catalogued. Dial-in time.",
	"Brewer added to the arsenal.",
	"Saved! Future brew sessions thank you.",
];

const REQUIRED_FIELDS: Partial<Record<keyof MachineForm, string>> = {
	brand: "Enter a brand for this brewer.",
};

const METHOD_OPTIONS = BREW_METHODS.map((method) => methodOption(method));

function formFromMachine(machine: Machines): MachineForm {
	return {
		name: machine.name,
		brand: machine.brand,
		model: machine.model,
		method: machine.method,
		grindRange: machine.grindRange,
		capacity: machine.capacity,
		purchaseDate: machine.purchaseDate,
	};
}

/**
 * `/log/machine` adds a Brewer; `?id=4` edits that one. Keyed on the id so
 * switching between them (e.g. `?id=4` -> `/log/machine`) starts a fresh form.
 */
export default function MachinesLog() {
	const [searchParams] = useSearchParams();
	const editId = idParam(searchParams.get("id"));
	return <MachineLogForm key={editId ?? "new"} editId={editId} />;
}

function MachineLogForm({ editId }: { editId: number | undefined }) {
	const [searchParams] = useSearchParams();
	const navigate = useNavigate();
	const brewMethod = searchParams.get("method");
	const returnToBrew =
		editId == null &&
		searchParams.get("brew") === "1" &&
		isBrewMethod(brewMethod);
	const [form, setForm] = useState<MachineForm>(() =>
		returnToBrew ? { ...INITIAL, method: brewMethod } : INITIAL,
	);
	const brewParams = new URLSearchParams(searchParams);
	brewParams.delete("brew");
	brewParams.set("resume", "1");
	const [status, setStatus] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const suggestions = useMachineSuggestions();

	// Editing a Brewer: its method locks once it has brews.
	const editing = useMachine(editId);
	const brewCount = useMachineBrewCount(editId) ?? 0;
	const methodLocked = editId != null && brewCount > 0;
	const loadedId = useRef<number | null>(null);
	useEffect(() => {
		if (!editing || loadedId.current === editing.id) return;
		loadedId.current = editing.id;
		setForm(formFromMachine(editing));
	}, [editing]);

	const [fieldErrors, setFieldErrors] = useState<
		Partial<Record<keyof MachineForm, string>>
	>({});

	function setField<K extends keyof MachineForm>(
		field: K,
		value: MachineForm[K],
	) {
		setForm((f) => ({ ...f, [field]: value }));
		setFieldErrors((errors) => ({ ...errors, [field]: undefined }));
	}

	async function handleSubmit(e: ChangeEvent) {
		e.preventDefault();
		setStatus("");
		const nextErrors = validateRequiredFields(form, REQUIRED_FIELDS);
		setFieldErrors(nextErrors);
		if (Object.keys(nextErrors).length > 0) {
			setStatus("Please complete required fields.");
			return;
		}

		setIsSaving(true);
		try {
			const machine = {
				name: form.name.trim(),
				brand: form.brand.trim(),
				model: form.model.trim(),
				method: form.method,
				grindRange: form.grindRange.trim(),
				capacity: form.capacity.trim(),
				purchaseDate: form.purchaseDate.trim(),
			};
			if (editing) {
				const { method, ...rest } = machine;
				await updateMachineById(
					methodLocked ? rest : { ...rest, method },
					editing.id,
				);
				setStatus("Brewer updated.");
				return;
			}
			const result = await addMachine(machine);
			if (result instanceof Error) {
				setStatus(result.message);
				return;
			}
			if (returnToBrew) {
				brewParams.set("brewer", String(result));
				navigate(
					{ pathname: "/log/brew", search: brewParams.toString() },
					{ replace: true },
				);
				return;
			}
			setForm(INITIAL);
			setStatus(
				SAVE_MESSAGES[Math.floor(Math.random() * SAVE_MESSAGES.length)],
			);
		} catch (err) {
			setStatus(err instanceof Error ? err.message : "Save failed.");
		} finally {
			setIsSaving(false);
		}
	}

	// Saving would add a second brewer instead of changing this one.
	if (editId != null && editing === null)
		return (
			<Notice
				className="mx-auto max-w-xl"
				title="Brewer not found"
				body="It may have been deleted, here or on another device."
				to="/library#brewers"
				action="Back to library"
			/>
		);

	return (
		<div className="mx-auto w-full max-w-4/5">
			<div className="grid gap-6 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-8">
				<aside className="lg:sticky lg:top-20 lg:self-start max-w-fit lg:block hidden">
					<div className="space-y-5 p-2 backdrop-blur-xs lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
						<PageTitle subtitle={editing?.name}>
							{editing ? "Edit brewer" : "Add a brewer"}
						</PageTitle>
						<div>
							{fieldErrors &&
								Object.entries(fieldErrors).map(([key, value]) => (
									<p key={key} className="text-xs text-destructive">
										{value}
									</p>
								))}
						</div>
					</div>
				</aside>
				<section>
					<form onSubmit={handleSubmit} className="space-y-10">
						<section className="space-y-4">
							<SectionTitle>Identity</SectionTitle>

							<div className="space-y-1.5">
								<FieldLabel htmlFor="brewer-name" required>
									Name
								</FieldLabel>
								<input
									id="brewer-name"
									className="w-full flex-1 rounded-lg border border-line-strong bg-paper-raised px-3 py-1.5 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60"
									placeholder="e.g. Daily Driver, The Beast"
									value={form.name}
									onChange={(e) => setField("name", e.target.value)}
									required
								/>
							</div>

							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="space-y-1.5">
									<FieldLabel htmlFor="brewer-brand" required>
										Brand
									</FieldLabel>
									<SingleChoiceChips
										id="brewer-brand"
										options={suggestions.brands}
										selected={form.brand}
										onChange={(v) => setField("brand", v)}
										placeholder="e.g. Onyx Coffee Lab"
										requiredField={fieldErrors.brand}
									/>
								</div>
								<div className="space-y-1.5">
									<FieldLabel htmlFor="brewer-model">Model</FieldLabel>
									<SingleChoiceChips
										id="brewer-model"
										options={suggestions.models}
										selected={form.model}
										onChange={(v) => setField("model", v)}
										placeholder="e.g. Onyx Coffee Lab"
									/>
								</div>
							</div>
						</section>

						<section className="space-y-4">
							<SectionTitle>Specs</SectionTitle>

							<div className="space-y-1.5">
								<FieldLabel htmlFor="brewer-grind-range">
									Grind range
								</FieldLabel>
								<input
									id="brewer-grind-range"
									className="w-full flex-1 rounded-lg border border-line-strong bg-paper-raised px-3 py-1.5 font-sans text-sm placeholder:text-ink-faint focus:outline-none focus:ring-1 focus:ring-crema/60"
									placeholder="e.g. 1–40 clicks"
									value={form.grindRange}
									onChange={(e) => setField("grindRange", e.target.value)}
								/>
							</div>
							<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
								<div className="space-y-2.5">
									<FieldLabel required>Method</FieldLabel>
									<SegmentedControl<BrewMethod>
										options={METHOD_OPTIONS}
										value={form.method}
										onChange={(method) => setField("method", method)}
										ariaLabel="Brew method"
										disabled={methodLocked || returnToBrew}
									/>
									{methodLocked && (
										<p className="font-sans text-xs text-muted-foreground">
											Locked: this brewer has brews
										</p>
									)}
								</div>
								<div className="space-y-1.5">
									<FieldLabel htmlFor="brewer-capacity">Capacity</FieldLabel>
									<SingleChoiceChips
										id="brewer-capacity"
										options={suggestions.capacities}
										selected={form.capacity}
										onChange={(v) => setField("capacity", v)}
										placeholder="e.g. 2 cups / 300ml"
									/>
								</div>
							</div>
						</section>

						<section className="space-y-4">
							<SectionTitle>Ownership</SectionTitle>

							<div className="space-y-1.5">
								<FieldLabel htmlFor="brewer-purchase-date">
									Purchase date
								</FieldLabel>
								<input
									id="brewer-purchase-date"
									type="date"
									className="w-full flex-1 rounded-lg border border-line-strong bg-paper-raised px-3 py-1.5 font-sans text-sm text-ink-soft focus:outline-none focus:ring-1 focus:ring-crema/60"
									value={form.purchaseDate}
									onChange={(e) => setField("purchaseDate", e.target.value)}
								/>
							</div>
						</section>

						<div className="space-y-3 border-t border-line pt-4">
							{status && (
								<p className="text-sm text-muted-foreground">{status}</p>
							)}
							{returnToBrew && (
								<Link
									className="key-line mr-4 inline-flex min-h-11 items-center text-sm"
									to={{ pathname: "/log/brew", search: brewParams.toString() }}
									replace
								>
									Back to Brew
								</Link>
							)}
							<button
								type="submit"
								disabled={
									!form.name.trim() || isSaving || (editId != null && !editing)
								}
								className="key-frame key-frame-light h-12 w-full rounded-xl bg-ink font-semibold text-sm text-paper transition-colors hover:bg-ink/85 disabled:opacity-40"
							>
								{isSaving ? "Saving…" : "Save brewer"}
							</button>
						</div>
					</form>
				</section>
			</div>
		</div>
	);
}
