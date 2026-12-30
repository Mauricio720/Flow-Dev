import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";

export function needsReplacement(sessionId: string | null, turn: ReviewSessionTurn | null) {
  return !sessionId || !turn || turn.status === "ended" || turn.status === "launch_failed" || turn.accountChanged;
}
