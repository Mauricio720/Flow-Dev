import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleWorkerDao } from "../../database/dao/reviewCycleWorkerDao";
import type { WorkCodeService } from "../worktrees/workCodeService";
import type { ReviewStepOpen } from "./reviewStepOpen";
import { regressionProfile } from "./cycleProfiles/regressionProfile";

export async function openRegressionStep(input: { cycle: ReviewCycleRecord; cycles: Pick<ReviewCycleWorkerDao, "transition">; code: Pick<WorkCodeService, "updatedFromBase">; open: Pick<ReviewStepOpen, "open">; now: () => Date }) {
  const { cycle } = input;
  const codeTree = await input.code.updatedFromBase({ taskId: cycle.taskId, projectId: cycle.projectId });
  const updated = await input.cycles.transition({ cycleId: cycle.id, revision: cycle.revision, next: { state: cycle.state, stepRole: cycle.stepRole, round: cycle.round, stepStartedAt: cycle.stepStartedAt, codeTree } });
  if (!updated) return null;
  const prompt = regressionProfile.prompts.regressionRunPrompt({ folder: updated.tasksFolder, round: updated.round, date: input.now() });
  return input.open.open({ cycle: updated, role: "regression", reportPath: "", prompt });
}
