import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { CycleStepRole, ReviewVerdict } from "./reviewCycleTypes";
import { batchCaveatsPrompt, batchRetryPrompt, caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt } from "./reviewPrompts";
import { qaCaveatsPrompt, qaExecutionContinuationPrompt, qaExecutionInitialPrompt, qaReplacementPrompt } from "./cycleProfiles/qaPrompts";

const FIRST_ROUND = 1;

export type RetryPromptInput = { cycle: ReviewCycleRecord; role: CycleStepRole; reportPath: string | null; verdict: ReviewVerdict | null; date?: Date; batch?: { number: number; label: string } };

export function retryPrompt(input: RetryPromptInput) {
  const { cycle, role, reportPath, verdict } = input;
  const { tasksFolder: folder, basis } = cycle;
  if (cycle.kind === "qa" && role === "execute") {
    const promptInput = { folder, reportPath: reportPath! };
    if (verdict === "caveats") return qaCaveatsPrompt(promptInput);
    return cycle.round === FIRST_ROUND ? qaExecutionInitialPrompt(promptInput) : qaExecutionContinuationPrompt(promptInput);
  }
  if (role === "qa_plan" || role === "qa") return qaReplacementPrompt({ folder, round: cycle.round, role, reportPath, date: input.date ?? cycle.updatedAt });
  if (role === "review") return cycle.round === FIRST_ROUND ? reviewInitialPrompt({ folder, partial: cycle.partial, basis }) : reviewContinuation({ folder, partial: cycle.partial, basis });
  if (input.batch) {
    const batch = { reportPath: reportPath!, batchNumber: input.batch.number };
    return verdict === "caveats" ? batchCaveatsPrompt(batch) : batchRetryPrompt(batch);
  }
  if (verdict === "caveats") return caveatsPrompt({ folder, reportPath: reportPath!, basis });
  return cycle.round === FIRST_ROUND ? executeInitialPrompt({ folder, reportPath: reportPath!, basis }) : executeContinuation({ folder, reportPath: reportPath!, basis });
}
