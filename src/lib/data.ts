/**
 * Application data boundary.
 *
 * UI code talks to this module only. Implementations can later be swapped for
 * a sync-aware adapter without changing screens. Dexie remains the local
 * cache; its live queries observe writes immediately.
 */
export {
	getBean,
	getAllBeans,
	getBeanSuggestions,
} from "./api/beans";
export { getBeanPicks } from "./api/beanPicks";
export {
	getRecentBrews,
	getLatestUnratedBrew,
	getLastBrewForBean,
	getPourOverSetupBrew,
	getBrewsForHistoryView,
	getBrewsForBeanId,
	getGrindSettingsForBean,
	getShotAdvice,
	getBrewFormStart,
} from "./api/brews";
export type {
	BrewEntry,
	BrewFormStart,
	GrindSettingSummary,
} from "./api/brews";
export {
	getAllMachines,
	getMachineBrewCount,
	getMachineSuggestions,
} from "./api/machines";
export {
	getAllRecipes,
	getRecipe,
	getRecipesForMethod,
} from "./api/recipes";
export {
	getBeanBrewInsights,
	getBrewCountForBeanId,
	getBeanDialInStates,
	getBrewMethodsInUse,
} from "./api/stats";
export { getPromotionSource, getRecipeBrewStats } from "./api/recipeStats";
export type { RecipeBrewStats } from "./api/recipeStats";
export { getJournalStats } from "./api/journalStats";
export { countCupsIn, getRecap } from "./api/recap";
export { getDatabaseCounts } from "./api/database";

export {
	addBean,
	addBrew,
	addMachine,
	addRecipe,
	addRecipeFromBrew,
	restoreBrewSession,
	saveBrewSession,
} from "../db/crud/add";
export {
	deleteBeanById,
	deleteBrewById,
	deleteMachineById,
	deleteRecipeById,
} from "../db/crud/delete";
export {
	changeBeanBags,
	editBean,
	linkBrewToRecipe,
	updateBeanById,
	updateBrewById,
	updateHeldBrew,
	updateMachineById,
	updateRecipeById,
} from "../db/crud/update";
export {
	clearDatabase,
	resetDatabaseWithSeed,
} from "../db/crud/seed";
export type { DatabaseSeedCounts } from "../db/crud/seed";
