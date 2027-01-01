"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { observedBadge } from "@/features/issues/assigned-work/workProgress";
import { OPERATION_LABELS } from "@/features/issues/map-targets/targetCopy";
import type { MapOperation } from "@/features/issues/map-targets/targetModel";
import { projectWorkTaskPath } from "@/lib/navigation/projectRoutes";
import { useItemIssues, type ItemIssue } from "../../hooks/useItemIssues";
import type { MapItemKind } from "../../mapContract";
import { RETRY } from "../../mapCopy";
import { ISSUES_EMPTY, ISSUES_FAILED, ISSUES_LOADING, ISSUES_TITLE, NO_RESPONSIBLE, SEE_MORE } from "./inspectorCopy";

function IssueEntry({ projectId, issue }: { projectId: string; issue: ItemIssue }) {
  return (
    <li className="space-y-0.5 border-t border-line py-2">
      <Link href={projectWorkTaskPath(projectId, issue.taskId)} className="block text-sm font-medium break-words text-ink hover:underline">
        <span className="font-mono text-xs text-ink-3">#{issue.issueNumber}</span> {issue.title}
      </Link>
      <p className="text-xs text-ink-2">{OPERATION_LABELS[issue.operation as MapOperation]} · {observedBadge(issue.progress)}</p>
      <p className="text-xs text-ink-3">{issue.operatorName ?? NO_RESPONSIBLE}</p>
    </li>
  );
}

export function ItemIssues({ projectId, kind, itemId }: { projectId: string; kind: MapItemKind; itemId: string }) {
  const { issues, loadMore, retry } = useItemIssues(projectId, kind, itemId);
  return (
    <section aria-label={ISSUES_TITLE} className="space-y-1">
      <h3 className="text-xs text-ink-3">{ISSUES_TITLE}</h3>
      {!issues && <p role="status" className="text-sm text-ink-2">{ISSUES_LOADING}</p>}
      {issues && !issues.failed && !issues.items.length && <p className="text-sm text-ink-2">{ISSUES_EMPTY}</p>}
      <ul>{issues?.items.map((issue) => <IssueEntry key={issue.id} projectId={projectId} issue={issue} />)}</ul>
      {issues?.failed && (
        <div role="alert" className="space-y-1">
          <p className="text-sm text-state-error-ink">{ISSUES_FAILED}</p>
          <Button type="button" variant="outline" size="sm" onClick={retry}>{RETRY}</Button>
        </div>
      )}
      {issues?.nextCursor && !issues.failed && <Button type="button" variant="outline" size="sm" onClick={() => void loadMore()}>{SEE_MORE}</Button>}
    </section>
  );
}
