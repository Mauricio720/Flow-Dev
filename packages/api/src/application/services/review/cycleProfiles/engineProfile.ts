import type { ReviewCycleRecord } from "../../../database/dao/reviewCycleDao";
import type { CycleStepRole, ReviewAction, ReviewRole } from "../reviewCycleTypes";
import { qaProfile } from "./qaProfile";
import { reviewProfile } from "./reviewProfile";

export function cycleProfile(cycle: ReviewCycleRecord) {
  return cycle.kind === "qa" ? qaProfile : reviewProfile;
}

export function cycleAction(cycle: ReviewCycleRecord, action: ReviewAction) {
  const position = { state: cycle.state, role: cycle.stepRole, round: cycle.round };
  if (cycle.kind === "qa") return qaProfile.rules.applyAction(position, action);
  return reviewProfile.rules.applyAction({ ...position, role: position.role as ReviewRole }, action);
}

export function cycleCaveatsPrompt(cycle: ReviewCycleRecord, reportPath: string) {
  const input = { folder: cycle.tasksFolder, reportPath, basis: cycle.basis };
  return cycle.kind === "qa" ? qaProfile.prompts.qaCaveatsPrompt(input) : reviewProfile.prompts.caveats(input);
}

export function replacementPrompt(input: { cycle: ReviewCycleRecord; role: CycleStepRole; reportPath: string | null; date: Date }) {
  const { cycle, role, reportPath, date } = input;
  if (cycle.kind !== "qa" || role === "review") return undefined;
  return qaProfile.prompts.qaReplacementPrompt({ folder: cycle.tasksFolder, role, round: cycle.round, reportPath, date });
}
