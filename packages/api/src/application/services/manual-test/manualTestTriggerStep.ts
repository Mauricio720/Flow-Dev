import type { ManualTestTriggerDao } from "../../database/dao/manualTestTriggerDao";
import type { ManualTestGuideDao } from "../../database/dao/manualTestGuideDao";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import type { ManualTestGuideService } from "./manualTestGuideService";
import { isDirectExecutionCandidate, isSessionTrigger, isTaskCompletionCandidate, isUsableOrigin } from "./manualTestTriggerRules";
import type { TickStep } from "../terminal/sessionTickStep";

export class ManualTestTriggerStep implements TickStep {
  readonly name = "manual_test_trigger";

  constructor(private readonly deps: { triggers: ManualTestTriggerDao; guides: Pick<ManualTestGuideDao, "findLatest">; taskSets: Pick<TaskSetLoader, "load">; service: Pick<ManualTestGuideService, "request">; hostId: string }) {}

  async run() {
    const handled = new Set<string>();
    await this.handleSessionCandidates(handled);
    await this.handleCycleCandidates(handled);
  }

  private async handleSessionCandidates(handled: Set<string>) {
    const candidates = await this.deps.triggers.settledSessions(this.deps.hostId);
    for (const candidate of candidates) {
      if (handled.has(candidate.taskId) || !isSessionTrigger(candidate) || !isUsableOrigin(candidate)) continue;
      const latest = await this.deps.guides.findLatest(candidate.taskId);
      if (latest && candidate.settledAt <= latest.createdAt) continue;
      if (isTaskCompletionCandidate(candidate) && !(await this.tasksAreComplete(candidate.taskId))) continue;
      const trigger = isDirectExecutionCandidate(candidate) ? "direct_finished" : "tasks_completed";
      await this.deps.service.request({ taskId: candidate.taskId, projectId: candidate.projectId, hostId: this.deps.hostId, trigger, sourceSessionId: candidate.sessionId });
      handled.add(candidate.taskId);
    }
  }

  private async handleCycleCandidates(handled: Set<string>) {
    const candidates = await this.deps.triggers.settledCycles(this.deps.hostId);
    for (const candidate of candidates) {
      if (handled.has(candidate.taskId)) continue;
      const latest = await this.deps.guides.findLatest(candidate.taskId);
      if (!latest || candidate.settledAt <= latest.createdAt) continue;
      await this.deps.service.request({ taskId: candidate.taskId, projectId: candidate.projectId, hostId: this.deps.hostId, trigger: candidate.kind === "qa" ? "qa_fixed" : "review_fixed", sourceSessionId: candidate.sessionId, sourceCycleId: candidate.cycleId });
      handled.add(candidate.taskId);
    }
  }

  private async tasksAreComplete(taskId: string) {
    const taskSet = await this.deps.taskSets.load(taskId);
    return taskSet !== null && taskSet.problem === null && taskSet.tasks.length > 0 && taskSet.tasks.every((task) => task.status === "completed");
  }
}
