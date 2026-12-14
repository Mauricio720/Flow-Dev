import type { ReviewFindingView } from "../reviewContract";
import { REVIEW_FINDING_PART_LABEL, REVIEW_SEVERITY_LABEL } from "../reviewRoundCopy";
import { ReviewMarkdown } from "./ReviewMarkdown";

const FINDING_PARTS = ["where", "problem", "fix"] as const;

function FindingPart({ label, source }: { label: string; source: string | null }) {
  if (!source) return null;
  return (
    <div className="space-y-1">
      <dt className="text-sm font-medium text-ink">{label}</dt>
      <dd><ReviewMarkdown source={source} /></dd>
    </div>
  );
}

export function ReviewFindingCard({ finding }: { finding: ReviewFindingView }) {
  return (
    <details className="rounded-md border border-line">
      <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-2 gap-y-0.5 px-3 py-2 text-sm">
        <span className="font-mono text-xs text-ink-3">{finding.id}</span>
        <span className="text-ink-2">{REVIEW_SEVERITY_LABEL[finding.severity]}</span>
        <span className="font-medium text-ink [overflow-wrap:anywhere]">{finding.title}</span>
      </summary>
      <dl className="space-y-3 border-t border-line px-3 py-3">
        {FINDING_PARTS.map((part) => <FindingPart key={part} label={REVIEW_FINDING_PART_LABEL[part]} source={finding[part]} />)}
      </dl>
    </details>
  );
}
