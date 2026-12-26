import type { AutomationDao, AutomationRecord } from "../application/database/dao/automationDao";
import { automationHistory } from "../application/services/automation/automationHistory";
import { awaitsPlanResume } from "../application/services/automation/automationStageState";
import type { ActionDecision } from "../application/services/automation/automationStepApply";
import { automationRequestKey } from "../application/services/automation/automationRequestKeys";
import type { AutomationSituationReader } from "../application/services/automation/automationSituation";
import { SystemMessageSender } from "../application/services/terminal/systemMessageSender";
import { automationPlanControls } from "./automationPlanControls";
import { createPlanRunService } from "./planRunComposition";
import { createPublicationService } from "./publicationComposition";
import { createQaService } from "./qaComposition";
import { createRegressionService } from "./regressionComposition";
import { createReviewService } from "./reviewComposition";
import type { WorkerParts } from "./sessionWorkerParts";

const CONTINUATION_MESSAGE = "Mensagem automática do Flow Dev: a sessão foi interrompida. Continue de onde parou e trabalhe até concluir a execução. Só pare antes disso se precisar de uma decisão minha; nesse caso, termine a resposta com a pergunta.";

type ActionContext = { parts: WorkerParts; situations: Pick<AutomationSituationReader, "read">; automations: Pick<AutomationDao, "events">; record: AutomationRecord; decision: ActionDecision };

export async function applyAutomationAction(context: ActionContext) {
  if (context.decision.kind === "start") return startStage(context);
  if (context.decision.stage === "execution") return continueExecution(context);
  if (context.decision.stage === "publication") return startStage(context);
  return requestCycleAction(context);
}

async function startStage({ parts, record, decision }: ActionContext) {
  const { taskId, projectId, startedBy: actorId, config } = record;
  const requestKey = automationRequestKey({ automationId: record.id, sequence: record.sequence });
  const host = { hostId: parts.identity.hostId, env: parts.env, tools: parts.tools };
  const base = { taskId, projectId, actorId, requestKey };
  if (decision.stage === "execution") return createPlanRunService(parts.database, { ...host, now: parts.now }).start(base);
  if (decision.stage === "review" && config.review) return createReviewService(parts.database, host).start({ ...base, reviewer: config.review.reviewer, fixes: config.review.fixes, partial: false, allowOpenSessions: true });
  if (decision.stage === "qa" && config.qa) return createQaService(parts.database, host).start({ ...base, qa: config.qa.qa, executor: config.qa.executor, confirmOpenSessions: true });
  if (decision.stage === "regression") return createRegressionService(parts.database, host).start({ ...base, runner: config.regression.runner, executor: config.regression.executor, confirmOpenSessions: true });
  if (decision.stage === "publication") return createPublicationService(parts.database, { ...host, now: parts.now }).start({ ...base, choice: config.publication.choice, baseBranch: config.publication.baseBranch });
}

async function continueExecution({ parts, situations, automations, record }: ActionContext) {
  const { taskId, projectId, startedBy: actorId } = record;
  const [{ execution }, events] = await Promise.all([situations.read({ taskId, projectId }), automations.events(record.id)]);
  if (!awaitsPlanResume(execution, automationHistory(events).resumedAt) && execution.sessionStatus === "interrupted" && execution.sessionId) {
    const requestKey = automationRequestKey({ automationId: record.id, sequence: record.sequence });
    return new SystemMessageSender({ messages: parts.messages }).send({ sessionId: execution.sessionId, content: CONTINUATION_MESSAGE, requestKey });
  }
  const run = createPlanRunService(parts.database, { hostId: parts.identity.hostId, env: parts.env, tools: parts.tools, now: parts.now });
  await automationPlanControls(parts.database, run).resume({ taskId, actorId });
}

async function requestCycleAction({ parts, record, decision }: ActionContext) {
  if (decision.kind !== "request") return;
  const { taskId, projectId, startedBy: by } = record;
  const host = { hostId: parts.identity.hostId, env: parts.env, tools: parts.tools };
  const request = (cycle: { id: string; revision: number }) => ({ taskId, cycleId: cycle.id, revision: cycle.revision, action: decision.action, by, at: parts.now() });
  if (decision.stage === "review") {
    const service = createReviewService(parts.database, host);
    const { cycle } = await service.get({ taskId });
    return cycle ? service.request(request(cycle)) : undefined;
  }
  if (decision.stage === "qa") {
    const service = createQaService(parts.database, host);
    const { cycle } = await service.get(taskId);
    return cycle ? service.request(request(cycle)) : undefined;
  }
  const service = createRegressionService(parts.database, host);
  const { cycle } = await service.get({ taskId, projectId });
  return cycle ? service.request(request(cycle)) : undefined;
}
