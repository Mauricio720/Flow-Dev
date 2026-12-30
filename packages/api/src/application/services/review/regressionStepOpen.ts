import type { WorkBaseService } from "../worktrees/workBaseService";
import { regressionProfile } from "./cycleProfiles/regressionProfile";
import { blockRound, type IntegrationStep } from "./regressionIntegrationStep";

export type RegressionMessenger = IntegrationStep["messenger"];

export async function openRegressionStep(input: IntegrationStep & { base: Pick<WorkBaseService, "integrate"> }) {
  const { cycle } = input;
  const result = await input.base.integrate({ taskId: cycle.taskId, projectId: cycle.projectId, cycleId: cycle.id, round: cycle.round, actorId: cycle.startedBy });
  if (result.kind !== "ready") return blockRound(input, result);
  const updated = await input.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: "reviewing", stepRole: "regression", round: cycle.round, stepStartedAt: cycle.stepStartedAt, codeTree: result.codeTree } });
  if (!updated) return null;
  const prompt = regressionProfile.prompts.regressionRunPrompt({ folder: updated.tasksFolder, round: updated.round, date: input.now() });
  return input.open.open({ cycle: updated, role: "regression", reportPath: "", prompt });
}
