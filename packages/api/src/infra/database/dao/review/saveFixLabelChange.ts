import type { CycleFixLabelChange } from "../../../../application/database/dao/reviewCycleDao";
import type { Database } from "../../client";
import { taskReviewFixLabels } from "../../schema";

export async function saveFixLabelChange(database: Database, input: { cycleId: string; change: CycleFixLabelChange }) {
  const { label, choice, chosen } = input.change;
  const values = { agent: choice.agent, model: choice.model, effort: choice.effort, chosen, sessionId: null };
  await database.insert(taskReviewFixLabels).values({ cycleId: input.cycleId, label, ...values }).onConflictDoUpdate({ target: [taskReviewFixLabels.cycleId, taskReviewFixLabels.label], set: values });
}
