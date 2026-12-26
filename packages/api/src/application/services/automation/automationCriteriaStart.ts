import type { CriteriaDao, CriteriaRecord } from "../../database/dao/criteriaDao";
import type { CriteriaService } from "../terminal/criteriaService";
import type { ControlScope } from "../terminal/sessionControlAuthorization";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { AutomationService } from "./automationService";
import type { StartInput } from "./automationServiceTypes";
import { TaskError } from "../tasks/taskErrors";

type Input = StartInput & { criteriaId: string; artifactVersion: number };
type Dependencies = { criteria: Pick<CriteriaDao, "findById">; criteriaService: Pick<CriteriaService, "decide">; automation: Pick<AutomationService, "findStarted" | "validateStart" | "start">; sessionStatus(scope: ControlScope): Promise<TerminalSessionStatus> };

export class AutomationCriteriaStart {
  constructor(private readonly deps: Dependencies) {}
  async start(input: Input) {
    const existing = await this.deps.automation.findStarted(input);
    if (existing) return existing;
    const record = await this.requireCriteria(input);
    await this.deps.automation.validateStart(input);
    if (record.status === "pending") await this.approve(input, record);
    return this.deps.automation.start(input);
  }
  private async approve(input: Input, record: CriteriaRecord) {
    const sessionStatus = await this.deps.sessionStatus({ projectId: input.projectId, taskId: input.taskId, sessionId: record.sessionId, actorId: input.actorId });
    await this.deps.criteriaService.decide({ record, sessionStatus, artifactVersion: input.artifactVersion, decision: "approve", actorId: input.actorId, requestKey: input.requestKey });
  }
  private async requireCriteria(input: Input): Promise<CriteriaRecord> {
    const record = await this.deps.criteria.findById(input.criteriaId);
    if (!record || record.taskId !== input.taskId || record.artifactVersion !== input.artifactVersion) throw new TaskError("criteria_changed");
    const approvedByThisRequest = record.status === "approved" && record.decisionRequestKey === input.requestKey && record.decidedByUserId === input.actorId;
    if (record.status !== "pending" && !approvedByThisRequest) throw new TaskError("criteria_changed");
    return record;
  }
}
