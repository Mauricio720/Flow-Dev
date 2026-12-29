import { and, eq, gt, inArray, or, sql } from "drizzle-orm";
import type { PreparingDocumentsDao } from "../../../../application/database/dao/preparingDocumentsDao";
import { deliveredDocumentRefs, WORK_DOCUMENT_SOURCE } from "../../../../schemas/workDocument";
import type { Database } from "../../client";
import { comprehensionRequests } from "../../schema/comprehension";

const TEXT_KIND = "text";
const PENDING_STATES = ["queued", "running"];

export class DrizzlePreparingDocumentsDao implements PreparingDocumentsDao {
  constructor(private readonly database: Database) {}

  async progress({ taskId, hostId, now }: Parameters<PreparingDocumentsDao["progress"]>[0]) {
    const textOfHost = and(eq(comprehensionRequests.hostId, hostId), eq(comprehensionRequests.kind, TEXT_KIND));
    const { exact, prefixes } = deliveredDocumentRefs(taskId);
    const delivered = or(eq(comprehensionRequests.sourceRef, exact), ...prefixes.map((prefix) => sql`starts_with(${comprehensionRequests.sourceRef}, ${prefix}::text)`));
    const pending = and(textOfHost, inArray(comprehensionRequests.state, PENDING_STATES), eq(comprehensionRequests.sourceType, WORK_DOCUMENT_SOURCE), delivered);
    if (!await this.exists(pending)) return null;
    const working = and(textOfHost, eq(comprehensionRequests.state, "running"), gt(comprehensionRequests.leaseUntil, now));
    return await this.exists(working) ? "moving" : "stalled";
  }

  private async exists(filter: ReturnType<typeof and>) {
    const [row] = await this.database.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(filter).limit(1);
    return Boolean(row);
  }
}
