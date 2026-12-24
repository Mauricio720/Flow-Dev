const REVIEW_REPORT_NAME = /review-(\d+)\.md$/;

export function fixLedgerPath(reportPath: string) {
  return REVIEW_REPORT_NAME.test(reportPath) ? reportPath.replace(REVIEW_REPORT_NAME, "correcoes-$1.md") : `${reportPath.slice(0, reportPath.lastIndexOf("/") + 1)}correcoes.md`;
}
