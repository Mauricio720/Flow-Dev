import { OTHER_PULL_REQUESTS_HEADING, OTHER_PULL_REQUESTS_UNCHECKED, pullRequestConflictTitle } from "../integrationCopy";
import type { BaseCheckView } from "../publicationContract";

type Props = { pullRequests: BaseCheckView["pullRequests"] };

export function PullRequestConflictNotice({ pullRequests }: Props) {
  if (pullRequests === null) return <p className="text-ink-2">{OTHER_PULL_REQUESTS_UNCHECKED}</p>;
  if (pullRequests.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="font-medium text-ink">{OTHER_PULL_REQUESTS_HEADING}</p>
      <ul className="space-y-2">
        {pullRequests.map((pullRequest) => (
          <li key={pullRequest.number} className="space-y-0.5">
            <p className="text-ink [overflow-wrap:anywhere]">{pullRequestConflictTitle(pullRequest)}</p>
            {pullRequest.files.map((path) => <p key={path} className="font-mono text-[13px] text-ink-2 [overflow-wrap:anywhere]">{path}</p>)}
          </li>
        ))}
      </ul>
    </div>
  );
}
