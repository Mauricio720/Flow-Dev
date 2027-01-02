import type { MapView } from "@/features/application-map/mapContract";
import { revisionChanges } from "@/features/application-map/components/inspector/revisionValues";
import type { MapProposal } from "../mapReconciliationClient";
import { MAP_ITEM_ADDED, MAP_ITEM_REMOVED } from "../mapReconciliationCopy";

type Change = MapProposal["changes"][number];

function fieldsOf(names: Record<string, string>, change: Change) {
  const map = { entities: Object.entries(names).map(([id, name]) => ({ id, name })), connections: [] } as unknown as MapView;
  const revision = { action: "updated", before: change.before ?? {}, after: change.after } as unknown as Parameters<typeof revisionChanges>[1];
  return revisionChanges(map, revision).filter((field) => field.before !== field.after);
}

function ChangeEntry({ names, change }: { names: Record<string, string>; change: Change }) {
  const removed = change.action === "removed";
  return (
    <li className="space-y-0.5">
      <p className="text-sm font-medium break-words text-ink">{String(change.name)}{change.action === "created" ? ` · ${MAP_ITEM_ADDED}` : ""}{removed ? ` · ${MAP_ITEM_REMOVED}` : ""}</p>
      {!removed && fieldsOf(names, change).map((field) => (
        <p key={field.field} className="text-sm break-words text-ink-2">{field.label}: <span className="line-through">{field.before}</span> <span aria-hidden="true">→</span><span className="sr-only">para</span> <span className="text-ink">{field.after}</span></p>
      ))}
    </li>
  );
}

export function MapProposalChanges({ names, changes }: { names: Record<string, string>; changes: Change[] }) {
  if (!changes.length) return null;
  return <ul className="space-y-2">{changes.map((change) => <ChangeEntry key={`${change.kind}:${change.id}`} names={names} change={change} />)}</ul>;
}
