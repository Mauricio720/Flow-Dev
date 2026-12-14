import type { ReviewFindingView, ReviewRoundView } from "./reviewContract";
import { REVIEW_SEVERITY_LABEL, REVIEW_SEVERITY_ORDER } from "./reviewRoundCopy";

const COUNT_SEPARATOR = " · ";

export const hasReport = (round: ReviewRoundView) => round.reportPath !== null && round.verdict !== null;

export function defaultReviewRound(rounds: ReviewRoundView[]): number | null {
  const withReport = rounds.filter(hasReport);
  return withReport.length === 0 ? null : Math.max(...withReport.map((round) => round.number));
}

export const reviewReportKeyOf = (cycleId: string, round: ReviewRoundView) => `${cycleId}:${round.number}:${round.reportVersionId ?? round.reportPath}`;

export function severityCounts(findings: ReviewFindingView[]): string {
  return REVIEW_SEVERITY_ORDER.flatMap((severity) => {
    const count = findings.filter((finding) => finding.severity === severity).length;
    return count > 0 ? [`${REVIEW_SEVERITY_LABEL[severity]} ${count}`] : [];
  }).join(COUNT_SEPARATOR);
}
