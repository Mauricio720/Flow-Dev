import type { BaseCheckView } from "../publicationContract";
import { BASE_UNCHECKED_WARNING, BASE_WARNING_NOTE, baseConflictHeading, openedInConflictHeading } from "../publicationCopy";
import { BaseConflictFiles } from "./BaseConflictFiles";
import { PullRequestConflictNotice } from "./PullRequestConflictNotice";

const OPENED_MOMENT = "opened";

function BaseWarning({ check }: { check: BaseCheckView }) {
  if (check.result === "unavailable" && check.moment !== OPENED_MOMENT) return <p className="text-ink-2">{BASE_UNCHECKED_WARNING}</p>;
  if (check.result !== "conflict") return null;
  const heading = check.moment === OPENED_MOMENT ? openedInConflictHeading(check.baseBranch) : baseConflictHeading(check.baseBranch);
  return (
    <div className="space-y-2">
      <h3 className="font-medium text-ink [overflow-wrap:anywhere]">{heading}</h3>
      <BaseConflictFiles files={check.files} />
      {check.moment === OPENED_MOMENT ? null : <p className="text-ink-2">{BASE_WARNING_NOTE}</p>}
    </div>
  );
}

export function BaseCheckWarning({ check }: { check: BaseCheckView }) {
  return (
    <div role="status" className="space-y-3 text-sm empty:hidden">
      <BaseWarning check={check} />
      <PullRequestConflictNotice pullRequests={check.pullRequests} />
    </div>
  );
}
