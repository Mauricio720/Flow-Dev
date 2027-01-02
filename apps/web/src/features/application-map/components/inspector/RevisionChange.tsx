import Link from "next/link";
import { projectWorkTaskPath } from "@/lib/navigation/projectRoutes";
import type { MapRevision, MapView } from "../../mapContract";
import { ACTION_LABELS, UNKNOWN_AUTHOR } from "./inspectorCopy";
import { revisionChanges } from "./revisionValues";

export function RevisionChange({ projectId, revision, map }: { projectId: string; revision: MapRevision; map: MapView }) {
  return (
    <li className="space-y-1 border-t border-line py-2">
      <p className="text-sm font-medium text-ink">
        Revisão {revision.number} · {revision.authorName ?? UNKNOWN_AUTHOR}
        {revision.issue ? <> · <Link href={projectWorkTaskPath(projectId, revision.issue.taskId)} className="font-mono text-xs underline">#{revision.issue.issueNumber}</Link></> : null}
      </p>
      <p className="text-xs text-ink-3">{ACTION_LABELS[revision.action]} · <time dateTime={String(revision.createdAt)}>{new Date(revision.createdAt).toLocaleString("pt-BR")}</time></p>
      {revisionChanges(map, revision).map((change) => (
        <p key={change.field} className="text-sm break-words text-ink-2">{change.label}: <span className="line-through">{change.before}</span> <span aria-hidden="true">→</span><span className="sr-only">para</span> <span className="text-ink">{change.after}</span></p>
      ))}
    </li>
  );
}
