import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { SystemMessageSender } from "../terminal/systemMessageSender";
import { requestKeyOf } from "./reviewRequestKeys";

export const INTEGRATION_RESTARTED = "O serviço reiniciou durante a integração com a base. Continue de onde parou e grave o relatório e a etapa como no pedido anterior.";

export type IntegrationRestartDeps = { cycles: Pick<ReviewCycleWorkerDao, "listForHost">; messages: Pick<SystemMessageSender, "send">; hostId: string; workerId: string };

export class IntegrationRestart {
  constructor(private readonly deps: IntegrationRestartDeps) {}

  async continueSession(sessionId: string) {
    const cycles = await this.deps.cycles.listForHost(this.deps.hostId);
    const cycle = cycles.find((item) => item.executeSessionId === sessionId && item.state === "executing" && item.stepRole === "integrate" && !item.pendingAction);
    if (!cycle) return false;
    const requestKey = requestKeyOf(`integration-restart:${cycle.id}:${this.deps.workerId}`);
    await this.deps.messages.send({ sessionId, content: INTEGRATION_RESTARTED, requestKey });
    return true;
  }
}
