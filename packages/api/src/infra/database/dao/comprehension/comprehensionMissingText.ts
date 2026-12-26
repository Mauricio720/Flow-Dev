import { and, desc, eq, isNotNull, ne, sql } from "drizzle-orm";
import type { NewTextRequest, SourceKey, StoredRequest } from "../../../../application/database/dao/comprehensionDao";
import type { Database } from "../../client";
import { comprehensionExperiences, comprehensionRequests } from "../../schema/comprehension";
import type { Tx } from "./comprehensionClaimGuard";
import { enqueueTextRequest, upsertExperience } from "./comprehensionEnqueue";
import { storedExperience } from "./comprehensionMapping";

const TEXT_KIND = "text";

export async function enqueueMissingText(database: Database, input: NewTextRequest): Promise<StoredRequest | null> {
  return database.transaction(async (tx) => {
    const experience = await upsertExperience(tx, input);
    await cancelSuperseded(tx, experience.id, input);
    if (experience.content || await hasTextRequest(tx, experience.id)) return null;
    return enqueueTextRequest(tx, experience.id, input);
  });
}

export async function latestGenerated(database: Database, key: SourceKey) {
  const finished = and(eq(comprehensionRequests.kind, TEXT_KIND), eq(comprehensionRequests.state, "ready"), sourceFilter(key));
  const generated = sql`${comprehensionExperiences.id} in (${database.select({ id: comprehensionRequests.experienceId }).from(comprehensionRequests).where(finished)})`;
  const [row] = await database.select().from(comprehensionExperiences).where(and(eq(comprehensionExperiences.projectId, key.projectId), isNotNull(comprehensionExperiences.content), generated)).orderBy(desc(comprehensionExperiences.createdAt)).limit(1);
  return row ? storedExperience(row) : null;
}

async function cancelSuperseded(tx: Tx, experienceId: string, key: Pick<SourceKey, "sourceType" | "sourceRef">) {
  const superseded = and(eq(comprehensionRequests.kind, TEXT_KIND), eq(comprehensionRequests.state, "queued"), ne(comprehensionRequests.experienceId, experienceId), sourceFilter(key));
  await tx.update(comprehensionRequests).set({ state: "cancelled", finishedAt: new Date() }).where(superseded);
}

async function hasTextRequest(tx: Tx, experienceId: string) {
  const requested = and(eq(comprehensionRequests.experienceId, experienceId), eq(comprehensionRequests.kind, TEXT_KIND), ne(comprehensionRequests.state, "cancelled"));
  const [row] = await tx.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(requested).limit(1);
  return Boolean(row);
}

function sourceFilter(key: Pick<SourceKey, "sourceType" | "sourceRef">) {
  return and(eq(comprehensionRequests.sourceType, key.sourceType), eq(comprehensionRequests.sourceRef, key.sourceRef));
}
