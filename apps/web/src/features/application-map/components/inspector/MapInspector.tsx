import type { MapSelection, MapView } from "../../mapContract";
import { findItem } from "../../mapNames";
import { ConnectionDetails } from "./ConnectionDetails";
import { EntityDetails } from "./EntityDetails";
import { GroupedConnections } from "./GroupedConnections";
import { INSPECTOR_LABEL, ITEM_GONE, NOTHING_SELECTED } from "./inspectorCopy";
import { ItemHistory } from "./ItemHistory";
import { ItemIssues } from "./ItemIssues";

type Props = { projectId: string; map: MapView; selected: MapSelection; onSelect: (selection: MapSelection) => void };

export function MapInspector(props: Props) {
  return (
    <aside aria-label={INSPECTOR_LABEL} className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-4">
      <InspectorBody {...props} />
    </aside>
  );
}

function InspectorBody({ projectId, map, selected, onSelect }: Props) {
  const pick = (id: string) => onSelect({ kind: "connection", id });
  if (!selected) return <p className="text-sm text-ink-2">{NOTHING_SELECTED}</p>;
  if (selected.kind === "line") return <GroupedConnections map={map} connectionIds={selected.connectionIds} onSelect={pick} />;
  const { entity, connection } = findItem(map, selected.id);
  if (!entity && !connection) return <p className="text-sm text-ink-2">{ITEM_GONE}</p>;
  return (
    <>
      {entity ? <EntityDetails projectId={projectId} map={map} entity={entity} onSelect={pick} /> : <ConnectionDetails map={map} connection={connection!} />}
      <ItemIssues key={`issues:${selected.id}`} projectId={projectId} kind={entity ? "entity" : "connection"} itemId={selected.id} />
      <ItemHistory key={selected.id} projectId={projectId} itemId={selected.id} map={map} />
    </>
  );
}
