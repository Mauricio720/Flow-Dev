import type { ReviewCycleRecord } from "../../../database/dao/reviewCycleDao";
import type { CycleStepRole, ReviewAction, ReviewRole } from "../reviewCycleTypes";
import { TaskError } from "../../tasks/taskErrors";
import { qaProfile } from "./qaProfile";
import { reviewProfile } from "./reviewProfile";
import { regressionProfile } from "./regressionProfile";
import type { RegressionRole } from "./regressionStageValidation";

export function cycleProfile(cycle: ReviewCycleRecord) {
  if (cycle.kind === "qa") return qaProfile;
  if (cycle.kind === "regression") return regressionProfile;
  return reviewProfile;
}

export function cycleAction(cycle: ReviewCycleRecord, action: ReviewAction) {
  const position = { state: cycle.state, role: cycle.stepRole, round: cycle.round };
  if (cycle.kind === "qa") return qaProfile.rules.applyAction(position, action);
  if (cycle.kind === "regression") return regressionProfile.rules.applyAction({ ...position, role: regressionRole(position.role) }, action);
  return reviewProfile.rules.applyAction({ ...position, role: reviewRole(position.role) }, action);
}

export function regressionRole(role: CycleStepRole): RegressionRole {
  if (role === "regression" || role === "execute" || role === "integrate") return role;
  throw new TaskError("review_action_invalid");
}

export function reviewRole(role: CycleStepRole): ReviewRole {
  if (role === "review" || role === "execute") return role;
  throw new TaskError("review_action_invalid");
}

export function cycleCaveatsPrompt(cycle: ReviewCycleRecord, reportPath: string) {
  const input = { folder: cycle.tasksFolder, reportPath, basis: cycle.basis };
  if (cycle.kind === "qa") return qaProfile.prompts.qaCaveatsPrompt(input);
  if (cycle.kind === "regression") return regressionProfile.prompts.regressionFixPrompt({ folder: cycle.tasksFolder, reportPath });
  return reviewProfile.prompts.caveats(input);
}

export function replacementPrompt(input: { cycle: ReviewCycleRecord; role: CycleStepRole; reportPath: string | null; date: Date }) {
  const { cycle, role, reportPath, date } = input;
  if (cycle.kind === "regression" && (role === "regression" || role === "execute")) return role === "execute" ? regressionProfile.prompts.regressionFixPrompt({ folder: cycle.tasksFolder, reportPath: reportPath! }) : regressionProfile.prompts.regressionRunPrompt({ folder: cycle.tasksFolder, round: cycle.round, date });
  if (cycle.kind !== "qa" || role === "review") return undefined;
  if (role !== "qa_plan" && role !== "qa" && role !== "execute") return undefined;
  return qaProfile.prompts.qaReplacementPrompt({ folder: cycle.tasksFolder, role, round: cycle.round, reportPath, date });
}
