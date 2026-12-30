import { INTEGRATION_DECISION_LABEL, INTEGRATION_EXTRA_FILES_HEADING, INTEGRATION_LABEL, conflictCountText, integrationHeadline } from "../integrationCopy";
import type { IntegrationView } from "../regressionContract";
import { PullRequestConflictNotice } from "./PullRequestConflictNotice";

type Props = { integration: IntegrationView };

const PATH_STYLE = "font-mono text-[13px] text-ink [overflow-wrap:anywhere]";

function ConflictFile({ path, decision, reason }: IntegrationView["files"][number]) {
  return (
    <li className="space-y-0.5">
      <p className={PATH_STYLE}>{path}</p>
      {decision ? <p className="text-ink-2 [overflow-wrap:anywhere]"><span className="font-medium text-ink">{INTEGRATION_DECISION_LABEL[decision]}</span>{reason ? `: ${reason}` : null}</p> : null}
    </li>
  );
}

function ExtraFiles({ paths }: { paths: string[] }) {
  if (paths.length === 0) return null;
  return (
    <div className="space-y-1">
      <p className="font-medium text-ink">{INTEGRATION_EXTRA_FILES_HEADING}</p>
      <ul className="space-y-0.5">{paths.map((path) => <li key={path} className={PATH_STYLE}>{path}</li>)}</ul>
    </div>
  );
}

function ConflictDetails({ integration }: Props) {
  if (integration.files.length === 0) return null;
  return (
    <details open={integration.result !== "resolved"}>
      <summary className="cursor-pointer text-ink-2">{conflictCountText(integration.files.length)}</summary>
      <div className="mt-2 space-y-3">
        <ul className="space-y-2">{integration.files.map((file) => <ConflictFile key={file.path} {...file} />)}</ul>
        <ExtraFiles paths={integration.extraFiles} />
      </div>
    </details>
  );
}

export function BaseIntegrationSummary({ integration }: Props) {
  return (
    <div role="group" aria-label={INTEGRATION_LABEL} className="space-y-2 text-sm">
      <p className="text-ink-2 [overflow-wrap:anywhere]">{integrationHeadline(integration)}</p>
      <ConflictDetails integration={integration} />
      <PullRequestConflictNotice pullRequests={integration.pullRequests} />
    </div>
  );
}
