import type { CriteriaDao } from "../../database/dao/criteriaDao";
import type { ExecutionPlanDao } from "../../database/dao/executionPlanDao";
import type { ExecutionReviewDao } from "../../database/dao/executionReviewDao";
import type { PublicationDao } from "../../database/dao/publicationDao";
import type { TerminalExecutionDao } from "../../database/dao/terminalExecutionDao";
import type { ApprovedPlanning, TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { WorkMachineDao, WorkMachineRecord } from "../../database/dao/workMachineDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { machineName } from "../machines/machineName";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import { automationPlanProblem } from "./automationPlanProblem";
import type { AutomationWorkFacts } from "./automationWorkFacts";

export type AutomationReadinessDeps = { planning: Pick<TerminalSessionDao, "approvedPlanning">; choices: Pick<WorktreeChoiceDao, "state">; machines: Pick<WorkMachineDao, "find">; publications: Pick<PublicationDao, "lastOpenedForTask">; sessions: Pick<TerminalExecutionDao, "sessionsOf">; reviews: Pick<ExecutionReviewDao, "findBySession">; criteria: Pick<CriteriaDao, "readProposalContext">; plans: Pick<ExecutionPlanDao, "find">; taskSets: Pick<TaskSetLoader, "load">; service: { running(): Promise<boolean> }; hostId: string };
type RouteFacts = Pick<AutomationWorkFacts, "planProblem" | "criteria" | "reviewerRecorded">;

export class AutomationReadinessReader {
  constructor(private readonly deps: AutomationReadinessDeps) {}

  async read({ taskId }: { taskId: string; projectId: string }): Promise<AutomationWorkFacts> {
    const [planning, worktree, machine, opened, serviceRunning] = await Promise.all([this.deps.planning.approvedPlanning(taskId), this.deps.choices.state(taskId), this.deps.machines.find(taskId), this.deps.publications.lastOpenedForTask(taskId), this.deps.service.running()]);
    const route = planning?.route === "direct_execution" ? await this.direct(taskId, planning) : await this.plan(taskId);
    return { planningApproved: planning !== null, workClosed: worktree.removedAt !== null, otherMachine: this.otherMachine(machine), serviceRunning, pullRequestOpened: opened !== null, ...route };
  }

  private otherMachine(machine: WorkMachineRecord | null) {
    return machine && machine.hostId !== this.deps.hostId ? machineName(machine.hostId, this.deps.hostId) : null;
  }

  private async plan(taskId: string): Promise<RouteFacts> {
    const [set, plan] = await Promise.all([this.deps.taskSets.load(taskId), this.deps.plans.find(taskId)]);
    return { planProblem: automationPlanProblem(set, plan), criteria: "missing", reviewerRecorded: false };
  }

  private async direct(taskId: string, planning: ApprovedPlanning): Promise<RouteFacts> {
    const latest = (await this.deps.sessions.sessionsOf(taskId)).find((session) => session.purpose === "route");
    const [review, context] = latest ? await Promise.all([this.deps.reviews.findBySession(latest.id), this.deps.criteria.readProposalContext(latest.id)]) : [null, null];
    const criteria = planning.approvedCriteriaPath !== null ? "approved" : context?.hasPendingProposal ? "pending" : "missing";
    return { planProblem: null, criteria, reviewerRecorded: review !== null };
  }
}
