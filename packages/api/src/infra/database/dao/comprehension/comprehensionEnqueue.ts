import { and, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { CONTRACT_VERSION } from "../../../../application/comprehension/experienceContent";
import type { StoredKnowledge } from "../../../../application/database/dao/comprehensionWorkerDao";
import { comprehensionExperiences, comprehensionRequests } from "../../schema/comprehension";
import type { Tx } from "./comprehensionClaimGuard";
import type { Database } from "../../client";
import type { NewIllustrationRequest, NewTextRequest, StoredRequest } from "../../../../application/database/dao/comprehensionDao";
import { toStoredRequest } from "./comprehensionMapping";

type NewRequest = { experienceId: string; sourceType: string; sourceRef: string; kind: "text" | "illustration"; illustrationKey: string | null; hostId: string; requestedBy: string | null; knowledge?: StoredKnowledge | null };

export async function enqueueText(database: Database, input: NewTextRequest): Promise<StoredRequest> {
  return database.transaction(async (tx) => {
    const experience = await upsertExperience(tx, input);
    return enqueueTextRequest(tx, experience.id, input);
  });
}

export async function enqueueIllustration(database: Database, input: NewIllustrationRequest): Promise<StoredRequest> {
  return database.transaction((tx) => enqueueRequest(tx, { ...input, kind: "illustration", illustrationKey: input.illustrationKey }));
}

export async function upsertExperience(tx: Tx, input: NewTextRequest) {
  const { projectId, profile, sourceHash, contractVersion } = input;
  const sourceFiles = { files: input.files, unread: input.unread };
  const key = [comprehensionExperiences.projectId, comprehensionExperiences.profile, comprehensionExperiences.sourceHash];
  const [experience] = await tx.insert(comprehensionExperiences).values({ projectId, profile, sourceHash, contractVersion, sourceFiles }).onConflictDoUpdate({ target: key, set: { sourceFiles } }).returning();
  if (!experience) throw new Error("Experience upsert did not return a row.");
  return experience;
}

export async function enqueueTextRequest(tx: Tx, experienceId: string, input: NewTextRequest) {
  const knowledge = await reusableKnowledge(tx, experienceId);
  const { sourceType, sourceRef, hostId, requestedBy } = input;
  return enqueueRequest(tx, { experienceId, sourceType, sourceRef, kind: "text", illustrationKey: null, hostId, requestedBy, knowledge });
}

async function reusableKnowledge(tx: Tx, experienceId: string) {
  const attempts = and(eq(comprehensionRequests.experienceId, experienceId), eq(comprehensionRequests.kind, "text"), ne(comprehensionRequests.state, "cancelled"));
  const [last] = await tx.select({ state: comprehensionRequests.state, knowledge: comprehensionRequests.knowledge }).from(comprehensionRequests).where(attempts).orderBy(desc(comprehensionRequests.createdAt)).limit(1);
  const knowledge = last?.state === "failed" ? last.knowledge as StoredKnowledge | null : null;
  return knowledge?.version === CONTRACT_VERSION ? knowledge : null;
}

async function enqueueRequest(tx: Tx, input: NewRequest) {
  const [inserted] = await tx.insert(comprehensionRequests).values(input).onConflictDoNothing().returning();
  if (inserted) return toStoredRequest(inserted);
  const illustrationKey = input.illustrationKey === null ? isNull(comprehensionRequests.illustrationKey) : eq(comprehensionRequests.illustrationKey, input.illustrationKey);
  const filter = [eq(comprehensionRequests.experienceId, input.experienceId), eq(comprehensionRequests.kind, input.kind), illustrationKey, inArray(comprehensionRequests.state, ["queued", "running"])];
  const [active] = await tx.select().from(comprehensionRequests).where(and(...filter)).orderBy(comprehensionRequests.createdAt).limit(1);
  if (!active) throw new Error("Active comprehension request disappeared during enqueue.");
  return toStoredRequest(active);
}
