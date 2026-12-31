import { and, eq, gt } from "drizzle-orm";
import type { MapChatClaim } from "../../../../application/database/dao/mapChatWorkerDao";
import { mapChatRequests } from "../../schema";
import type { Database } from "../../client";

export type Tx = Parameters<Parameters<Database["transaction"]>[0]>[0];

export function activeMapClaim(claim: MapChatClaim, now: Date) {
  return and(eq(mapChatRequests.id, claim.requestId), eq(mapChatRequests.hostId, claim.hostId), eq(mapChatRequests.state, "running"), eq(mapChatRequests.fence, claim.fence), gt(mapChatRequests.leaseUntil, now));
}

export async function hasActiveMapClaim(tx: Tx, claim: MapChatClaim, now: Date) {
  const [row] = await tx.select({ id: mapChatRequests.id }).from(mapChatRequests).where(activeMapClaim(claim, now)).limit(1).for("update");
  return Boolean(row);
}
