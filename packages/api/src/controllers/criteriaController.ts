import type { CriteriaDao } from "../application/database/dao/criteriaDao";
import type { CriteriaDecision } from "../application/terminal/acceptanceCriteria";
import type { SessionControlAuthorization } from "../application/services/terminal/sessionControlAuthorization";
import type { CriteriaService } from "../application/services/terminal/criteriaService";
import { toDecidedCriteriaView } from "../application/services/terminal/criteriaView";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { TerminalSessionStatus } from "../application/terminal/terminalSessionStatus";
import type { SessionPrincipal } from "../context";

export type DecideCriteriaInput = { projectId: string; taskId: string; sessionId: string; criteriaId: string; artifactVersion: number; decision: CriteriaDecision; adjustment?: string; requestKey: string };
export type CriteriaControllerDeps = { control: SessionControlAuthorization; criteria: Pick<CriteriaDao, "findById" | "capturedContent">; service: Pick<CriteriaService, "decide"> };

export class CriteriaController {
  constructor(private readonly deps: CriteriaControllerDeps) {}

  async decide(actor: SessionPrincipal, input: DecideCriteriaInput) {
    const session = await this.deps.control.requireOwnActive({ projectId: input.projectId, taskId: input.taskId, sessionId: input.sessionId, actorId: actor.userId }, "criteria.decide");
    const record = await this.deps.criteria.findById(input.criteriaId);
    if (!record || record.sessionId !== input.sessionId || record.taskId !== input.taskId) throw new TaskError("criteria_not_found");
    const decided = await this.deps.service.decide({ record, sessionStatus: session.status as TerminalSessionStatus, artifactVersion: input.artifactVersion, decision: input.decision, adjustment: input.adjustment, actorId: actor.userId, requestKey: input.requestKey });
    const content = await this.deps.criteria.capturedContent(decided.record);
    return { criteria: toDecidedCriteriaView(decided.record, content ?? "") };
  }
}
