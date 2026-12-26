import type { AutomationRecord } from "../../database/dao/automationDao";
import type { IssueClaimDao } from "../../database/dao/issueClaimDao";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { WorkMachineDao } from "../../database/dao/workMachineDao";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import type { AutomationSituationReader } from "./automationSituation";
import type { AutomationSituation } from "./automationSituationTypes";

export type AutomationGuardChecks = { claims: Pick<IssueClaimDao, "claimByTask">; planning: Pick<TerminalSessionDao, "approvedPlanning">; machines: Pick<WorkMachineDao, "find"> };

const CLAIMED_STATE = "claimed";
const CLAIM_LOST_MESSAGE = "A operadora do trabalho mudou.";
const PLANNING_MESSAGE = "O planejamento não está mais aprovado.";
const MACHINE_MESSAGE = "O trabalho mudou de máquina.";

export class AutomationGuards {
  constructor(private readonly situations: Pick<AutomationSituationReader, "read">, private readonly hostId: string, private readonly checks: AutomationGuardChecks) {}

  async read(record: AutomationRecord): Promise<AutomationSituation | null> {
    if (record.hostId !== this.hostId) return null;
    const [workProblem, situation] = await Promise.all([this.workProblem(record), this.situations.read({ taskId: record.taskId, projectId: record.projectId })]);
    const problem = workProblem ?? (situation.tasksReadable === false ? taskErrorMessage("task_set_unavailable") : null);
    return problem ? { ...situation, workProblem: problem } : situation;
  }

  private async workProblem({ taskId, projectId, startedBy }: AutomationRecord) {
    const [claim, planning, machine] = await Promise.all([this.checks.claims.claimByTask(projectId, taskId), this.checks.planning.approvedPlanning(taskId), this.checks.machines.find(taskId)]);
    if (claim?.state !== CLAIMED_STATE || claim.operatorUserId !== startedBy) return CLAIM_LOST_MESSAGE;
    if (!planning) return PLANNING_MESSAGE;
    return machine && machine.hostId !== this.hostId ? MACHINE_MESSAGE : null;
  }
}
