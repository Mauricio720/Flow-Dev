import { and, eq, inArray } from "drizzle-orm";
import type { ComprehensionClaim } from "../../../../application/database/dao/comprehensionWorkerDao";
import { comprehensionImages, comprehensionRequests } from "../../schema/comprehension";
import type { Tx } from "./comprehensionClaimGuard";

export type NewIllustrations = { keys: string[]; identities: Record<string, string>; now: Date };
type StoredImage = { id: string; key: string; identity: string | null };
type KeptImage = StoredImage & { nextKey: string };

export async function settleIllustrations(tx: Tx, claim: ComprehensionClaim, next: NewIllustrations) {
  await retireIllustrationRequests(tx, claim.experienceId, next.now);
  const columns = { id: comprehensionImages.id, key: comprehensionImages.illustrationKey, identity: comprehensionImages.identity };
  const stored = await tx.select(columns).from(comprehensionImages).where(eq(comprehensionImages.experienceId, claim.experienceId));
  const kept = matchImages(stored, next);
  await dropImages(tx, stored.filter((image) => !kept.some((item) => item.id === image.id)));
  await renameImages(tx, kept.filter((image) => image.key !== image.nextKey));
  for (const key of next.keys) if (!kept.some((image) => image.nextKey === key)) await insertIllustrationRequest(tx, claim, { key, now: next.now });
  return kept.length;
}

function matchImages(stored: StoredImage[], { keys, identities }: NewIllustrations) {
  const free = [...stored];
  return keys.flatMap((nextKey): KeptImage[] => {
    const index = free.findIndex((image) => image.identity !== null && image.identity === identities[nextKey]);
    return index < 0 ? [] : [{ ...free.splice(index, 1)[0]!, nextKey }];
  });
}

async function retireIllustrationRequests(tx: Tx, experienceId: string, now: Date) {
  const drawings = and(eq(comprehensionRequests.experienceId, experienceId), eq(comprehensionRequests.kind, "illustration"));
  await tx.delete(comprehensionRequests).where(and(drawings, eq(comprehensionRequests.state, "failed")));
  await tx.update(comprehensionRequests).set({ state: "cancelled", finishedAt: now, leaseUntil: null }).where(and(drawings, inArray(comprehensionRequests.state, ["queued", "running"])));
}

async function dropImages(tx: Tx, images: StoredImage[]) {
  if (images.length) await tx.delete(comprehensionImages).where(inArray(comprehensionImages.id, images.map((image) => image.id)));
}

async function renameImages(tx: Tx, images: KeptImage[]) {
  const rename = (id: string, illustrationKey: string) => tx.update(comprehensionImages).set({ illustrationKey }).where(eq(comprehensionImages.id, id));
  for (const image of images) await rename(image.id, `renaming:${image.id}`);
  for (const image of images) await rename(image.id, image.nextKey);
}

async function insertIllustrationRequest(tx: Tx, claim: ComprehensionClaim, { key, now }: { key: string; now: Date }) {
  const { experienceId, sourceType, sourceRef, hostId, requestedBy } = claim;
  await tx.insert(comprehensionRequests).values({ experienceId, sourceType, sourceRef, kind: "illustration", illustrationKey: key, hostId, requestedBy, createdAt: now }).onConflictDoNothing();
}
