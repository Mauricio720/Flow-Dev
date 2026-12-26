import type { QaRoundView } from "../qaContract";
import { QA_REPORT_HEADING } from "../qaCopy";
import type { QaTab } from "../hooks/useQaTab";
import type { TerminalScope } from "../terminalContract";
import { QaFullReport } from "./QaFullReport";
import { QaRoundSummary } from "./QaRoundSummary";
import { RoundDocument } from "./RoundDocument";

type Props = { scope: TerminalScope; round: QaRoundView | undefined; report: QaTab["report"] };

export function QaReport({ scope, round, report }: Props) {
  if (!round?.reportPath || !round.verdict) return null;
  return (
    <article aria-label={QA_REPORT_HEADING} className="space-y-4">
      <div className="space-y-4 rounded-xl border border-line bg-raised px-5 py-5">
        <QaRoundSummary round={{ number: round.number, verdict: round.verdict, reportPath: round.reportPath }} content={report.content} />
      </div>
      <RoundDocument scope={scope} reportVersionId={round.reportVersionId}>
        <QaFullReport round={round.number} path={round.reportPath} report={report} />
      </RoundDocument>
    </article>
  );
}
