import { ArrowUpRightIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { QueueItem } from "../contract";
import type { ClaimPhase } from "../hooks/useClaim";
import { safeIssueUrl } from "../workModel";
import { ClaimOutcome } from "./ClaimOutcome";
import { IssueDeletionAction } from "@/features/issues/issue-deletion";
import { projectWorkPath } from "@/lib/navigation/projectRoutes";

type Props = { projectId: string; item: QueueItem; phase: ClaimPhase; onClaim: (item: QueueItem) => void; onDeleted: () => void };

function IssueLink({ item }: { item: QueueItem }) {
  const url = safeIssueUrl(item.url);
  const title = <span className="font-medium [overflow-wrap:anywhere]">{item.title}</span>;
  if (!url) return title;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">{title}<ArrowUpRightIcon size={13} aria-hidden="true" /></a>;
}

export function QueueRow({ projectId, item, phase, onClaim, onDeleted }: Props) {
  const busy = phase.phase === "claiming" || phase.phase === "settled";
  return (
    <li className="@container px-5 py-4">
      <div className="flex flex-col gap-3 @md:flex-row @md:items-start @md:justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-sm"><IssueLink item={item} /></p>
          <p className="font-mono text-xs text-ink-3">{item.repository.owner}/{item.repository.name} #{item.number}</p>
          <p className="text-xs text-ink-3">Status no quadro: {item.status}</p>
          <ClaimOutcome projectId={projectId} phase={phase} />
        </div>
        <div className="flex items-center gap-1">
          <IssueDeletionAction target={{ kind: "queue", projectId, issueNodeId: item.issueNodeId }} returnTo={projectWorkPath(projectId)} onComplete={onDeleted} />
          <Button type="button" size="sm" disabled={busy} onClick={() => onClaim(item)} aria-label={`Reivindicar #${item.number} ${item.title}`}>Reivindicar</Button>
        </div>
      </div>
    </li>
  );
}
