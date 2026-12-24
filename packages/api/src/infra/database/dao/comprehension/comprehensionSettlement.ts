import { createHash } from "node:crypto";
import { and, eq, gt, inArray } from "drizzle-orm";
import type { ComprehensionClaim, IllustrationSettlement, TextSettlement } from "../../../../application/database/dao/comprehensionWorkerDao";
import { comprehensionExperiences, comprehensionImages, comprehensionOpenings, comprehensionRequests } from "../../schema/comprehension";
import type { Database } from "../../client";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

export function completeText(database: Database, claim: ComprehensionClaim, result: TextSettlement, now = new Date()) {
  return database.transaction(async (tx) => {
    if (!await hasActiveClaim(tx, claim, now)) return false;
    await tx.update(comprehensionExperiences).set({ content: result.content, report: result.report, contractVersion: result.content.version, agent: result.agent, model: result.model, effort: result.effort, generatedAt: now }).where(eq(comprehensionExperiences.id, claim.experienceId));
    await tx.update(comprehensionRequests).set({ state: "cancelled", finishedAt: now, leaseUntil: null }).where(and(eq(comprehensionRequests.experienceId, claim.experienceId), eq(comprehensionRequests.kind, "illustration"), inArray(comprehensionRequests.state, ["queued", "running"])));
    await tx.delete(comprehensionImages).where(eq(comprehensionImages.experienceId, claim.experienceId));
    for (const block of result.content.blocks) if (block.type === "illustration") await insertIllustrationRequest({ tx, claim, key: block.key, now });
    if (claim.requestedBy) await tx.insert(comprehensionOpenings).values({ userId: claim.requestedBy, projectId: claim.projectId, sourceType: claim.sourceType, sourceRef: claim.sourceRef, experienceId: claim.experienceId }).onConflictDoUpdate({ target: [comprehensionOpenings.userId, comprehensionOpenings.projectId, comprehensionOpenings.sourceType, comprehensionOpenings.sourceRef], set: { experienceId: claim.experienceId, openedAt: now } });
    await tx.update(comprehensionRequests).set({ state: "ready", leaseUntil: null, finishedAt: now }).where(and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.fence, claim.fence)));
    return true;
  });
}

export function completeIllustration(database: Database, claim: ComprehensionClaim, result: IllustrationSettlement, now = new Date()) {
  return database.transaction(async (tx) => {
    if (!await hasActiveClaim(tx, claim, now)) return false;
    if (result.png.length > MAX_IMAGE_BYTES || !hasPngSignature(result.png)) return false;
    const sha256 = createHash("sha256").update(result.png).digest("hex");
    await tx.insert(comprehensionImages).values({ experienceId: claim.experienceId, illustrationKey: claim.illustrationKey!, altText: result.altText, sizeBytes: result.png.length, sha256, content: result.png }).onConflictDoUpdate({ target: [comprehensionImages.experienceId, comprehensionImages.illustrationKey], set: { id: crypto.randomUUID(), altText: result.altText, sizeBytes: result.png.length, sha256, content: result.png, createdAt: now } });
    await tx.update(comprehensionRequests).set({ state: "ready", leaseUntil: null, finishedAt: now }).where(and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.fence, claim.fence)));
    return true;
  });
}

async function hasActiveClaim(tx: Parameters<Parameters<Database["transaction"]>[0]>[0], claim: ComprehensionClaim, now: Date) {
  const [row] = await tx.select({ id: comprehensionRequests.id }).from(comprehensionRequests).where(and(eq(comprehensionRequests.id, claim.requestId), eq(comprehensionRequests.state, "running"), eq(comprehensionRequests.fence, claim.fence), gt(comprehensionRequests.leaseUntil, now))).limit(1).for("update");
  return Boolean(row);
}

async function insertIllustrationRequest(input: { tx: Parameters<Parameters<Database["transaction"]>[0]>[0]; claim: ComprehensionClaim; key: string; now: Date }) {
  const { tx, claim, key, now } = input;
  await tx.insert(comprehensionRequests).values({ experienceId: claim.experienceId, sourceType: claim.sourceType, sourceRef: claim.sourceRef, kind: "illustration", illustrationKey: key, hostId: claim.hostId, requestedBy: claim.requestedBy, createdAt: now }).onConflictDoNothing();
}

function hasPngSignature(bytes: Uint8Array) {
  return PNG_SIGNATURE.every((value, index) => bytes[index] === value);
}
