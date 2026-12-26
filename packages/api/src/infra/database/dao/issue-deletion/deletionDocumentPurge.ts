import { sql } from "drizzle-orm";
import { WORK_DOCUMENT_SOURCE } from "../../../../schemas/workDocument";
import type { Database } from "../../client";

export function purgeDocumentExperiences(database: Database, taskId: string) {
  return database.execute(sql`DELETE FROM comprehension_experiences WHERE id IN (SELECT experience_id FROM comprehension_requests WHERE source_type = ${WORK_DOCUMENT_SOURCE} AND split_part(source_ref, ':', 2) = ${taskId}::text)`);
}
