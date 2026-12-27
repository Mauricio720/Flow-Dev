import { QA_CONTENT_FAILED, QA_PLAN_EMPTY, QA_PLAN_GROUP_LABEL, QA_PLAN_HEADING, QA_PLAN_LOADING } from "../qaCopy";
import type { QaPlanDocument } from "../qaContract";
import type { QaTab } from "../hooks/useQaTab";
import { QaMarkdownView } from "./QaMarkdownView";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

type Props = { plan: QaTab["plan"]; ready: boolean };

const GROUP_ORDER = ["journeys", "charters", "scenarios", "other"] as const;
const fileNameOf = (path: string) => path.split("/").pop() ?? path;

function PlanGroup({ group, documents }: { group: QaPlanDocument["group"]; documents: QaPlanDocument[] }) {
  if (documents.length === 0) return null;
  return (
    <section aria-label={QA_PLAN_GROUP_LABEL[group]} className="space-y-3">
      <h4 className="text-sm font-medium text-ink">{QA_PLAN_GROUP_LABEL[group]}</h4>
      {documents.map((document) => (
        <article key={document.path} aria-label={document.path} className="space-y-3 rounded-xl border border-line bg-raised px-5 py-5">
          <h5 className="font-mono text-[13px] font-medium text-ink [overflow-wrap:anywhere]">{document.path}</h5>
          <QaMarkdownView source={document.markdown} reportPath={document.path} round={0} images={[]} documentName={fileNameOf(document.path)} />
        </article>
      ))}
    </section>
  );
}

function PlanBody({ plan }: { plan: QaTab["plan"] }) {
  if (plan.failed) return <p role="alert" className="text-sm text-destructive">{QA_CONTENT_FAILED}</p>;
  if (!plan.view) return <LoadingSkeleton label={QA_PLAN_LOADING} shape="document" />;
  if (plan.view.documents.length === 0) return <p className="text-sm text-ink-2">{QA_PLAN_EMPTY}</p>;
  return <>{GROUP_ORDER.map((group) => <PlanGroup key={group} group={group} documents={plan.view!.documents.filter((document) => document.group === group)} />)}</>;
}

export function QaPlan({ plan, ready }: Props) {
  if (!ready) return null;
  return (
    <section aria-label={QA_PLAN_HEADING} className="space-y-3">
      <h3 className="text-sm font-medium text-ink">{QA_PLAN_HEADING}</h3>
      <PlanBody plan={plan} />
    </section>
  );
}
