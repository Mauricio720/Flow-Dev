import { readFile } from "node:fs/promises";
import { requireSql } from "../infra/database/client";

type JournalEntry = { tag: string; when: number };

const sql = requireSql();
try {
  const journalUrl = new URL("../../drizzle/meta/_journal.json", import.meta.url);
  const journal: { entries: JournalEntry[] } = JSON.parse(await readFile(journalUrl, "utf8"));
  const applied = await sql<{ created_at: string }[]>`select created_at from drizzle.__drizzle_migrations`;
  const unmatchedTimes = applied.map((row) => Number(row.created_at));
  for (const entry of journal.entries) {
    const position = unmatchedTimes.indexOf(entry.when);
    if (position === -1) console.log(entry.tag);
    else unmatchedTimes.splice(position, 1);
  }
} finally {
  await sql.end();
}
