import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { CONTRACT_VERSION } from "../../../../application/comprehension/experienceContent";
import type { StoredKnowledge } from "../../../../application/database/dao/comprehensionWorkerDao";
import { comprehensionExperiences, comprehensionRequests } from "../../schema/comprehension";
import type { Tx } from "./comprehensionClaimGuard";
import type { Database } from "../../client";
import type { NewIllustrationRequest, NewTextRequest, StoredRequest } from "../../../../application/database/dao/comprehensionDao";
import { toStoredRequest } from "./comprehensionMapping";

export async function enqueueText(database: Database, input: NewTextRequest): Promise<StoredRequest> {
  return database.transaction(async (tx) => {
    const [experience] = await tx.insert(comprehensionExperiences).values({ projectId: input.projectId, profile: input.profile, sourceHash: input.sourceHash, contractVersion: input.contractVersion, sourceFiles: { files: input.files, unread: input.unread } }).onConflictDoUpdate({ target: [comprehensionExperiences.projectId, comprehensionExperiences.profile, comprehensionExperiences.sourceHash], set: { sourceFiles: { files: input.files, unread: input.unread } } }).returning();
    if (!experience) throw new Error("Experience upsert did not return a row.");
    const knowledge = await reusableKnowledge(tx, experience.id);
    return enqueueRequest(tx, { experienceId: experience.id, sourceType: input.sourceType, sourceRef: input.sourceRef, kind: "text", illustrationKey: null, hostId: input.hostId, requestedBy: input.requestedBy, knowledge });
  });
}

export async function enqueueIllustration(database: Database, input: NewIllustrationRequest): Promise<StoredRequest> {
  return database.transaction((tx) => enqueueRequest(tx, { ...input, kind: "illustration", illustrationKey: input.illustrationKey }));
}

async function reusableKnowledge(tx: Tx, experienceId: string) {
  const attempts = and(eq(comprehensionRequests.experienceId, experienceId), eq(comprehensionRequests.kind, "text"), ne(comprehensionRequests.state, "cancelled"));
  const [last] = await tx.select({ state: comprehensionRequests.state, knowledge: comprehensionRequests.knowledge }).from(comprehensionRequests).where(attempts).orderBy(desc(comprehensionRequests.createdAt)).limit(1);
  const knowledge = last?.state === "failed" ? last.knowledge as StoredKnowledge | null : null;
  return knowledge?.version === CONTRACT_VERSION ? knowledge : null;
}

type NewRequest = { experienceId: string; sourceType: string; sourceRef: string; kind: "text" | "illustration"; illustrationKey: string | null; hostId: string; requestedBy: string; knowledge?: StoredKnowledge | null };

async function enqueueRequest(tx: Tx, input: NewRequest) {
  const [inserted] = await tx.insert(comprehensionRequests).values(input).onConflictDoNothing().returning();
  if (inserted) return toStoredRequest(inserted);
  const illustrationKey = input.illustrationKey === null ? isNull(comprehensionRequests.illustrationKey) : eq(comprehensionRequests.illustrationKey, input.illustrationKey);
  const filter = [eq(comprehensionRequests.experienceId, input.experienceId), eq(comprehensionRequests.kind, input.kind), illustrationKey, inArray(comprehensionRequests.state, ["queued", "running"])];
  const [active] = await tx.select().from(comprehensionRequests).where(and(...filter)).orderBy(comprehensionRequests.createdAt).limit(1);
  if (!active) throw new Error("Active comprehension request disappeared during enqueue.");
  return toStoredRequest(active);
}
