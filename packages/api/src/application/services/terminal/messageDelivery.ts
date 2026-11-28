import type { TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { RuntimeHandle } from "../../terminal/agentSessionRuntime";
import type { SessionMessageDao, SessionMessageRecord } from "../../terminal/sessionInteractionPorts";
import type { SessionStatusDao } from "../../terminal/sessionStatusPorts";
import type { RequestCancellation } from "./requestCancellation";
import type { SessionHandleRegistry } from "./sessionHandleRegistry";
import { errorFields, type SessionLog } from "./sessionLog";
import type { TickStep } from "./sessionTickStep";

const CHOICE_REJECTED_REASON = "route_switch_choice_rejected";

type ChoiceRejection = { sessionId: string; handle: RuntimeHandle; queued: SessionMessageRecord[]; error: unknown };

export type DeliveryDeps = { registry: SessionHandleRegistry; messages: Pick<SessionMessageDao, "listUndelivered" | "markDelivered" | "markUndelivered" | "insertSystemMessage">; sessions?: { findById(sessionId: string): Promise<TerminalSessionRecord | null> }; status: Pick<SessionStatusDao, "markEnded">; cancellation: Pick<RequestCancellation, "cancelAll">; flush: () => Promise<void>; now: () => Date; log: SessionLog };

export class MessageDeliveryStep implements TickStep {
  readonly name = "delivery";

  constructor(private readonly deps: DeliveryDeps) {}

  async run() {
    for (const sessionId of this.deps.registry.ids()) {
      const queued = await this.deps.messages.listUndelivered(sessionId);
      const handle = this.deps.registry.get(sessionId);
      if (queued.length === 0 || !handle) continue;
      if (!await this.applyChoice(sessionId, handle, queued)) continue;
      for (const message of queued) handle.push(message.content);
      await this.deps.messages.markDelivered(queued.map((message) => message.id), this.deps.now());
      this.deps.log.info("delivered", { sessionId, count: queued.length });
    }
  }

  private async applyChoice(sessionId: string, handle: RuntimeHandle, queued: SessionMessageRecord[]) {
    if (!handle.applyChoice || !this.deps.sessions) return true;
    const session = await this.deps.sessions.findById(sessionId);
    if (!session?.model || !session.effort) return true;
    try {
      const changed = await handle.applyChoice({ model: session.model, effort: session.effort });
      if (changed) this.deps.log.info("route_switch.choice_applied", { sessionId, model: session.model, effort: session.effort });
      return true;
    } catch (error) {
      this.deps.log.error("delivery_failed", { sessionId, reason: "choice_rejected", ...errorFields(error) });
      await this.endAfterChoiceRejection({ sessionId, handle, queued, error });
      return false;
    }
  }

  private async endAfterChoiceRejection({ sessionId, handle, queued, error }: ChoiceRejection) {
    await this.deps.cancellation.cancelAll(sessionId);
    try {
      await handle.close();
    } catch (closeError) {
      this.deps.log.error("delivery_close_failed", { sessionId, ...errorFields(closeError) });
    }
    await this.deps.flush();
    this.deps.registry.delete(sessionId);
    const reason = error instanceof Error ? error.message : String(error);
    await this.deps.status.markEnded({ sessionId, reason: CHOICE_REJECTED_REASON, at: this.deps.now() });
    await this.deps.messages.insertSystemMessage({ sessionId, content: `A troca de modelo foi recusada pelo runtime: ${reason}. A sessão foi encerrada.`, occurredAt: this.deps.now() });
    await this.deps.messages.markUndelivered(queued.map((message) => message.id));
  }
}
