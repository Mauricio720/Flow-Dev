import type { ReviewCycleRecord } from "../../database/dao/reviewCycleDao";
import type { ReviewCycleNext } from "../../database/dao/reviewCycleWorkerDao";
import type { ReviewVerdict } from "./reviewCycleTypes";
import { reachedRoundLimit, ROUND_LIMIT_FAILURE, type RoundLimitReader } from "../automation/roundLimit";

export async function reviewRoundLimit(input: { reader?: RoundLimitReader; cycle: ReviewCycleRecord; verdict: ReviewVerdict; at: Date }): Promise<ReviewCycleNext | null> {
  if (!input.reader || input.verdict !== "rejected") return null;
  const limit = await input.reader.roundLimitFor(input.cycle.taskId);
  if (!reachedRoundLimit({ round: input.cycle.round, limit })) return null;
  const stage = input.cycle.kind === "qa" ? "O QA" : "A Revisão";
  return { state: "failed", stepRole: "execute", round: input.cycle.round, stepStartedAt: null, failure: `${stage} chegou ao limite de ${limit} rodadas sem aprovação`, failureCode: ROUND_LIMIT_FAILURE, endedAt: null };
}
