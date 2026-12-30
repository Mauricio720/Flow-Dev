import type { BaseCheckView } from "../publicationContract";
import { BASE_REFUSED_NOTE, BASE_UNAVAILABLE_MESSAGE, baseConflictHeading } from "../publicationCopy";
import type { RegressionRerun } from "../regressionRerunContext";
import { BaseCheckWarning } from "./BaseCheckWarning";
import { BaseConflictFiles } from "./BaseConflictFiles";
import { PullRequestConflictNotice } from "./PullRequestConflictNotice";
import { RegressionRerunAction } from "./RegressionRerunAction";

type Props = { check: BaseCheckView | null; rerun: RegressionRerun | null };

const FRAME = "space-y-3 rounded-xl border border-line bg-raised px-5 py-4 text-sm";

function Refusal({ check, rerun }: { check: BaseCheckView; rerun: RegressionRerun | null }) {
  if (check.result === "unavailable") return <p className={`${FRAME} text-ink`}>{BASE_UNAVAILABLE_MESSAGE}</p>;
  return (
    <div className={FRAME}>
      <h3 className="font-medium text-ink [overflow-wrap:anywhere]">{baseConflictHeading(check.baseBranch)}</h3>
      <BaseConflictFiles files={check.files} />
      <p className="text-ink-2">{BASE_REFUSED_NOTE}</p>
      {rerun ? <RegressionRerunAction rerun={rerun} /> : null}
    </div>
  );
}

export function BaseCheckNotice({ check, rerun }: Props) {
  if (!check) return null;
  if (!check.blocking) return <BaseCheckWarning check={check} />;
  return (
    <div className="space-y-3 text-sm">
      <Refusal check={check} rerun={rerun} />
      {check.pullRequests?.length ? <PullRequestConflictNotice pullRequests={check.pullRequests} /> : null}
    </div>
  );
}
