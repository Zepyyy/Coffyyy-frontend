import { db } from "@/db/db";
import { buildJournalStats, type JournalStats } from "@/lib/journalStats";

export async function getJournalStats(): Promise<JournalStats | null> {
	const [beans, brews] = await Promise.all([
		db.Beans.toArray(),
		db.Brews.toArray(),
	]);
	return buildJournalStats(beans, brews);
}
