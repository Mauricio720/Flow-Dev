import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { illustrationModules } from "../../../../application/comprehension/readableExperience";
import type { ComprehensionClaim, IllustrationSettlement, TextSettlement } from "../../../../application/database/dao/comprehensionWorkerDao";
import { comprehensionExperiences, comprehensionImages, comprehensionRequests } from "../../schema/comprehension";
import type { Database } from "../../client";
import { hasActiveClaim, recordReadingOpening, type Tx } from "./comprehensionClaimGuard";
import { settleIllustrations } from "./illustrationSettlement";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

export function completeText(database: Database, claim: ComprehensionClaim, result: TextSettlement, now = new Date()) {
  return database.transaction(async (tx) => {
    if (!await hasActiveClaim(tx, claim, now)) return null;
    await tx.update(comprehensionExperiences).set({ content: result.content, report: result.report, contractVersion: result.content.version, agent: result.agent, model: result.model, effort: result.effort, generatedAt: now }).where(eq(comprehensionExperiences.id, claim.experienceId));
    const keys = illustrationModules(result.content).map((module) => module.key);
    const keptImages = await settleIllustrations(tx, claim, { keys, identities: result.identities, now });
    await recordReadingOpening(tx, claim, now);
    await finishRequest(tx, claim, now);
    return { keptImages };
  });
}

export function completeIllustration(database: Database, claim: ComprehensionClaim, result: IllustrationSettlement, now = new Date()) {
  return database.transaction(async (tx) => {
    if (!await hasActiveClaim(tx, claim, now)) return false;
    if (result.png.length > MAX_IMAGE_BYTES || !hasPngSignature(result.png)) return false;
    const sha256 = createHash("sha256").update(result.png).digest("hex");
    const image = { altText: result.altText, sizeBytes: result.png.length, sha256, content: result.png, identity: result.identity };
    const key = [comprehensionImages.experienceId, comprehensionImages.illustrationKey];
    await tx.insert(comprehensionImages).values({ experienceId: claim.experienceId, illustrationKey: claim.illustrationKey!, ...image }).onConflictDoUpdate({ target: key, set: { id: crypto.randomUUID(), ...image, createdAt: now } });
    await finishRequest(tx, claim, now);
    return true;
  });
}

async function finishRequest(tx: Tx, claim: ComprehensionClaim, now: Date) {
  await tx.update(comprehensionRequests).set({ state: "ready", knowledge: null, leaseUntil: null, finishedAt: now }).where(and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.fence, claim.fence)));
}

function hasPngSignature(bytes: Uint8Array) {
  return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}
