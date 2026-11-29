import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewRole, ReviewVerdict } from "./reviewCycleTypes";
import { batchCaveatsPrompt, batchRetryPrompt, caveatsPrompt, executeContinuation, executeInitialPrompt, reviewContinuation, reviewInitialPrompt } from "./reviewPrompts";

const FIRST_ROUND = 1;

export type RetryPromptInput = { cycle: ReviewCycleRecord; role: ReviewRole; reportPath: string | null; verdict: ReviewVerdict | null; batch?: { number: number; label: string } };

export function retryPrompt(input: RetryPromptInput) {
  const { cycle, role, reportPath, verdict } = input;
  const { tasksFolder: folder, basis } = cycle;
  if (role === "review") return cycle.round === FIRST_ROUND ? reviewInitialPrompt({ folder, partial: cycle.partial, basis }) : reviewContinuation({ folder, partial: cycle.partial, basis });
  if (input.batch) {
    const batch = { reportPath: reportPath!, batchNumber: input.batch.number };
    return verdict === "caveats" ? batchCaveatsPrompt(batch) : batchRetryPrompt(batch);
  }
  if (verdict === "caveats") return caveatsPrompt({ folder, reportPath: reportPath!, basis });
  return cycle.round === FIRST_ROUND ? executeInitialPrompt({ folder, reportPath: reportPath!, basis }) : executeContinuation({ folder, reportPath: reportPath!, basis });
}
