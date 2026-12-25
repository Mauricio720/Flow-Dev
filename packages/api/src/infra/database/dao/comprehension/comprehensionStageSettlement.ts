import { and, eq, isNull } from "drizzle-orm";
import type { ComprehensionFailure } from "../../../../application/comprehension/comprehensionErrors";
import type { ExperienceContentV2 } from "../../../../application/comprehension/contract/content";
import { CURRENT_VERSION } from "../../../../application/comprehension/readableExperience";
import type { ComprehensionClaim, StoredKnowledge } from "../../../../application/database/dao/comprehensionWorkerDao";
import type { Database } from "../../client";
import { comprehensionExperiences, comprehensionRequests, type ComprehensionRequest } from "../../schema/comprehension";
import { hasActiveClaim, recordReadingOpening, type ReadingTarget, type Tx } from "./comprehensionClaimGuard";

export type CompositionFailed = { reason: ComprehensionFailure; partial: StoredKnowledge; now: Date };
type PartialReading = { target: ReadingTarget; knowledge: StoredKnowledge; now: Date };

export function failComposition(database: Database, claim: ComprehensionClaim, failure: CompositionFailed) {
  const { reason, partial, now } = failure;
  return database.transaction(async (tx) => {
    if (!await hasActiveClaim(tx, claim, now)) return false;
    await tx.update(comprehensionRequests).set({ state: "failed", reason, knowledge: partial, finishedAt: now, leaseUntil: null }).where(eq(comprehensionRequests.id, claim.requestId));
    await savePartialReading(tx, { target: claim, knowledge: partial, now });
    return true;
  });
}

export async function saveAbandonedReading(tx: Tx, request: ComprehensionRequest, now: Date) {
  if (!request.knowledge) return;
  const [experience] = await tx.select({ projectId: comprehensionExperiences.projectId }).from(comprehensionExperiences).where(eq(comprehensionExperiences.id, request.experienceId));
  if (experience) await savePartialReading(tx, { target: { ...request, projectId: experience.projectId }, knowledge: request.knowledge as StoredKnowledge, now });
}

async function savePartialReading(tx: Tx, { target, knowledge, now }: PartialReading) {
  const content: ExperienceContentV2 = { version: CURRENT_VERSION, units: knowledge.units, plan: null, sections: [] };
  const { provider, model, effort } = knowledge.choice;
  const empty = and(eq(comprehensionExperiences.id, target.experienceId), isNull(comprehensionExperiences.content));
  const saved = await tx.update(comprehensionExperiences).set({ content, report: knowledge.report, contractVersion: CURRENT_VERSION, agent: provider, model, effort, generatedAt: now }).where(empty).returning({ id: comprehensionExperiences.id });
  if (saved.length) await recordReadingOpening(tx, target, now);
}
