import type { OwnedSessionsDao } from "../../database/dao/ownedSessionsDao";
import type { RequestCancellation } from "./requestCancellation";
import type { SessionHandleRegistry } from "./sessionHandleRegistry";
import type { SessionLog } from "./sessionLog";
import type { TickStep } from "./sessionTickStep";

export type OwnershipFenceDeps = {
  registry: Pick<SessionHandleRegistry, "ids" | "get" | "delete">;
  sessions: OwnedSessionsDao;
  cancellation: Pick<RequestCancellation, "cancelAll">;
  hostId: string;
  log: SessionLog;
};

export class OwnershipFenceStep implements TickStep {
  readonly name = "ownership_fence";

  constructor(private readonly deps: OwnershipFenceDeps) {}

  async run() {
    const sessionIds = this.deps.registry.ids();
    for (const sessionId of await this.deps.sessions.lostSessionIds({ sessionIds, hostId: this.deps.hostId })) await this.fence(sessionId);
  }

  private async fence(sessionId: string) {
    const handle = this.deps.registry.get(sessionId);
    this.deps.registry.delete(sessionId);
    await handle?.abandon();
    await this.deps.cancellation.cancelAll(sessionId);
    this.deps.log.info("work_machine.fenced", { sessionId, hostId: this.deps.hostId });
  }
}
