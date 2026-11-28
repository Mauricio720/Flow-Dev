import { desc, eq, type SQL } from "drizzle-orm";
import type { PublicationRecord } from "../../../../application/database/dao/publicationDao";
import type { Database } from "../../client";
import { taskPublications } from "../../schema";

export async function readPublicationRecord(database: Database, where: SQL | undefined, newest = false) {
  const query = database.select().from(taskPublications).where(where);
  const [row] = await (newest ? query.orderBy(desc(taskPublications.startedAt)) : query).limit(1);
  return row ? row as PublicationRecord : null;
}

export async function readPublicationRecords(database: Database, where: SQL | undefined) {
  const rows = await database.select().from(taskPublications).where(where).orderBy(taskPublications.startedAt);
  return rows as PublicationRecord[];
}
