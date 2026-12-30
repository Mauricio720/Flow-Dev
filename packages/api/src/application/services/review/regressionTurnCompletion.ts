import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";

export function completedAfter(turn: ReviewSessionTurn | null, startedAt: Date): turn is ReviewSessionTurn {
  return Boolean(turn && !turn.pending && turn.lastTurnEndedAt && turn.lastTurnEndedAt > startedAt);
}
