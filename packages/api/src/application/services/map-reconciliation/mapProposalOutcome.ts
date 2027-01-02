import type { ReviewSessionTurn } from "../../database/dao/reviewCycleWorkerDao";
import type { MapProposalReport, ParseMapProposalReport } from "../../map-reconciliation/mapProposalReport";

const INTERRUPTED_REASON = "A sessão de proposta foi interrompida antes de terminar.";
const LAUNCH_FAILED_REASON = "Não foi possível abrir a sessão de proposta.";

export type MapProposalOutcome = { state: "ready"; report: MapProposalReport } | { state: "failed"; reason: string } | null;

export function mapProposalOutcome(input: { turn: ReviewSessionTurn; report: string | null; startedAt: Date; parse: ParseMapProposalReport }): MapProposalOutcome {
  const { turn } = input;
  if (turn.status === "asking" || turn.pending || turn.status === "opening") return null;
  if (turn.status === "launch_failed") return failed(turn.launchError ?? LAUNCH_FAILED_REASON);
  if (turn.status === "interrupted") return failed(usageLimitReason(turn, input.startedAt) ?? INTERRUPTED_REASON);
  if (turn.status === "waiting" && !turn.lastTurnEndedAt) return null;
  if (turn.status !== "waiting" && turn.status !== "ended") return null;
  const report = input.parse(input.report);
  return report.ok ? { state: "ready", report: report.report } : failed(report.reason);
}

function usageLimitReason(turn: ReviewSessionTurn, startedAt: Date) {
  return turn.usageLimitNote && turn.usageLimitNote.at > startedAt ? turn.usageLimitNote.content : null;
}

function failed(reason: string): MapProposalOutcome {
  return { state: "failed", reason };
}
