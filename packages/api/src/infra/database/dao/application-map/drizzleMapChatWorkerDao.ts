import { and, eq } from "drizzle-orm";
import type { AgentChoice } from "../../../../application/agents/agentTypes";
import type { MapChatClaim, MapChatWorkerDao } from "../../../../application/database/dao/mapChatWorkerDao";
import { nextMapLease } from "../../../../application/application-map/mapChatWorkerRules";
import type { Database } from "../../client";
import { mapChatRequests } from "../../schema";
import { claimMapChat, sweepMapChat } from "./mapChatClaim";
import { activeMapClaim } from "./mapChatClaimGuard";

export class DrizzleMapChatWorkerDao implements MapChatWorkerDao {
  constructor(private readonly database: Database, private readonly now: () => Date = () => new Date()) {}

  claim(hostId: string) {
    return claimMapChat(this.database, hostId, this.now());
  }

  async heartbeat(claim: MapChatClaim) {
    const now = this.now();
    const [row] = await this.database.update(mapChatRequests).set({ leaseUntil: nextMapLease(now) }).where(activeMapClaim(claim, now)).returning({ id: mapChatRequests.id });
    return Boolean(row);
  }

  async assign(claim: MapChatClaim, choice: AgentChoice) {
    await this.database.update(mapChatRequests).set({ provider: choice.provider, model: choice.model, effort: choice.effort }).where(activeMapClaim(claim, this.now()));
  }

  async fail(claim: MapChatClaim, reason: string) {
    const now = this.now();
    const [row] = await this.database.update(mapChatRequests).set({ state: "failed", reason, finishedAt: now, leaseUntil: null }).where(activeMapClaim(claim, now)).returning({ id: mapChatRequests.id });
    return Boolean(row);
  }

  async requeue(claim: MapChatClaim) {
    const now = this.now();
    const [row] = await this.database.update(mapChatRequests).set({ state: "queued", leaseUntil: null }).where(and(activeMapClaim(claim, now), eq(mapChatRequests.attempts, claim.attempts))).returning({ id: mapChatRequests.id });
    return Boolean(row);
  }

  sweep() {
    return sweepMapChat(this.database, this.now());
  }
}
