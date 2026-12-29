import { Plus, Search, X } from "lucide-react";
import PageTitle from "@/components/layout/PageTitle";
import { useEffect, useRef } from "react";
import { Link, Navigate, useLocation, useSearchParams } from "react-router";
import JournalPage from "@/components/layout/JournalPage";
import BrewerCounter from "@/components/library/BrewerCounter";
import PackingTable from "@/components/library/PackingTable";
import { useLoadedBeans } from "@/hooks/api/useBeans";
import { useUrlParams } from "@/hooks/useUrlParams";
import { useUrlSearch } from "@/hooks/useUrlSearch";
import { useLoadedMachines } from "@/hooks/api/useMachines";
import { useBeanDialInStates } from "@/hooks/api/useStats";
import { methodConfig } from "@/lib/brewMethods";
import { byVerdict } from "@/lib/verdict";

export default function Library() {
	const [params] = useSearchParams();
	// Recipes moved to their own page; keep old bookmarks working.
	if (params.get("tab") === "recipes") {
		return <Navigate to="/recipes" replace />;
	}
	return <LibraryPage />;
}

function LibraryPage() {
	const [params, updateParams] = useUrlParams();
	const searchInput = useRef<HTMLInputElement>(null);
	const { hash } = useLocation();
	const target =
		params.get("tab") === "machines" ? "brewers" : hash.replace("#", "");
	const search = params.get("q") ?? "";
	const sortByVerdict = params.get("sort") !== "added";
	const query = search.trim().toLowerCase();
	const loadedBeans = useLoadedBeans();
	const loadedMachines = useLoadedMachines();
	const loaded = loadedBeans != null && loadedMachines != null;
	const allBeans = loadedBeans ?? [];
	const allMachines = loadedMachines ?? [];
	const beanDialInStates = useBeanDialInStates();
	const dialInByBean = new Map(
		beanDialInStates.map((state) => [state.beanId, state]),
	);

	useEffect(() => {
		// The brewers above the beans take up their height once they are read.
		if (loaded && target) document.getElementById(target)?.scrollIntoView();
	}, [loaded, target]);

	function updateParam(key: string, value: string) {
		updateParams((next) => {
			if (value) next.set(key, value);
			else next.delete(key);
		});
	}

	const searchField = useUrlSearch(search, (value) => updateParam("q", value));

	function matchesSearch(fields: Array<string | undefined | null>) {
		return fields.join(" ").toLowerCase().includes(query);
	}

	const beans = allBeans.filter((bean) =>
		matchesSearch([
			bean.name,
			bean.brand,
			bean.dominantNote,
			...(bean.origin ?? []),
			...(bean.region ?? []),
			...(bean.process ?? []),
			...(bean.flavors ?? []),
		]),
	);
	if (sortByVerdict) beans.sort(byVerdict);
	const openBags = beans.filter((bean) => !bean.finished);
	const emptyBags = beans.filter((bean) => bean.finished);

	const machines = allMachines.filter((machine) =>
		matchesSearch([
			machine.name,
			machine.brand,
			machine.model,
			methodConfig(machine.method).label,
		]),
	);

	return (
		<JournalPage>
			<div className="space-y-6 sm:space-y-10">
				<header
					className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4"
					data-grain-quiet
				>
					<PageTitle>Library</PageTitle>
					<div className="flex w-full items-center border-b border-line-strong focus-within:border-dye sm:max-w-xs">
						<Search className="size-4 shrink-0 text-ink-soft" aria-hidden />
						<input
							ref={searchInput}
							type="search"
							aria-label="Search beans and brewers"
							placeholder="Search beans and brewers"
							className="min-h-11 min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-ink-soft [&::-webkit-search-cancel-button]:hidden"
							value={searchField.text}
							onChange={(event) => searchField.type(event.target.value)}
						/>
						{searchField.text && (
							<button
								type="button"
								aria-label="Clear search"
								className="grid size-11 shrink-0 place-items-center text-ink-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-dye"
								onClick={() => {
									searchField.clear();
									updateParam("q", "");
									searchInput.current?.focus();
								}}
							>
								<X className="size-4" aria-hidden />
							</button>
						)}
					</div>
				</header>

				{query && (
					<p role="status" className="sr-only">
						{beans.length} of {allBeans.length} beans, {machines.length} of{" "}
						{allMachines.length} brewers
					</p>
				)}

				<section
					id="brewers"
					aria-labelledby="brewers-heading"
					className="scroll-mt-16"
				>
					<div
						className="flex items-center justify-between gap-4 border-b border-line pb-1"
						data-grain-quiet
					>
						<h2
							id="brewers-heading"
							className="font-display text-3xl text-foreground"
						>
							Brewers
						</h2>
						<LibraryAddLink to="/log/machine">Add brewer</LibraryAddLink>
					</div>
					{machines.length > 0 ? (
						<BrewerCounter machines={machines} />
					) : (
						<p className="mt-3 text-sm text-ink-soft" data-grain-quiet>
							{allMachines.length
								? "No brewers match your search."
								: loadedMachines && "No brewers yet."}
						</p>
					)}
				</section>

				<section
					id="beans"
					aria-labelledby="beans-heading"
					className="scroll-mt-20"
				>
					<div
						className="flex items-center justify-between gap-2 border-b border-line pb-1"
						data-grain-quiet
					>
						<h2
							id="beans-heading"
							className="font-display text-3xl text-foreground"
						>
							Beans
						</h2>
						<div className="flex min-w-0 flex-wrap items-center justify-end gap-x-1 sm:gap-x-3">
							{allBeans.length > 1 && (
								<select
									aria-label="Sort beans"
									value={sortByVerdict ? "" : "added"}
									onChange={(event) => updateParam("sort", event.target.value)}
									className="min-h-11 max-w-full bg-transparent text-[15px] font-medium text-ink-soft hover:text-foreground focus-visible:outline-2 focus-visible:outline-dye"
								>
									<option value="">By verdict</option>
									<option value="added">As added</option>
								</select>
							)}
							<LibraryAddLink to="/log/bean">Add bean</LibraryAddLink>
						</div>
					</div>
					{openBags.length > 0 && (
						<PackingTable
							label="Open bags"
							beans={openBags}
							dialInByBean={dialInByBean}
						/>
					)}
					{emptyBags.length > 0 && (
						<>
							<h3
								className="mt-10 border-b border-line pb-2 font-display text-2xl text-ink-soft"
								data-grain-quiet
							>
								Empty bags
							</h3>
							<PackingTable
								label="Empty bags"
								beans={emptyBags}
								dialInByBean={dialInByBean}
								small
							/>
						</>
					)}
					{beans.length === 0 && (
						<p className="mt-3 text-sm text-ink-soft" data-grain-quiet>
							{allBeans.length
								? "No beans match your search."
								: loadedBeans && "No beans yet."}
						</p>
					)}
				</section>
			</div>
		</JournalPage>
	);
}

function LibraryAddLink({ to, children }: { to: string; children: string }) {
	return (
		<Link
			to={to}
			className="inline-flex min-h-11 shrink-0 items-center gap-1.5 px-1 text-[15px] font-medium text-ink-soft transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-dye"
		>
			<Plus className="size-3.5" aria-hidden />
			{children}
		</Link>
	);
}
