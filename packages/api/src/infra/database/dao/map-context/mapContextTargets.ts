import { mapAtRevision } from "../../../../application/application-map/mapAtRevision";
import type { MapConnection, MapEntity } from "../../../../application/application-map/mapTypes";
import type { MapContextTarget } from "../../../../application/services/map-context/mapContextTypes";
import { directConnections, type ConnectionView, type StateAt } from "./mapContextConnections";
import type { MapContextGuideRow, MapContextLinkRow, readMapRows } from "./mapContextRows";

type MapRows = Awaited<ReturnType<typeof readMapRows>>;
type Link = MapContextLinkRow["link"];

export function mapContextTargets(rows: MapContextLinkRow[], map: MapRows) {
  const stateAt = cachedStates(map);
  const linkedAt = new Map(rows.flatMap(({ link }) => link.entityId ? [[link.entityId, link.baseRevision] as const] : []));
  return rows.map(({ link }, index) => contextTarget({ link, number: index + 1, guides: map.guides }, { stateAt, linkedAt }));
}

function cachedStates({ snapshot, revisions }: MapRows): StateAt {
  const states = new Map<number, ReturnType<typeof mapAtRevision>>();
  return (revision) => {
    const state = states.get(revision) ?? mapAtRevision({ snapshot, revisions, revision });
    states.set(revision, state);
    return state;
  };
}

function contextTarget(input: { link: Link; number: number; guides: MapContextGuideRow[] }, view: ConnectionView): MapContextTarget {
  const { link, number } = input;
  const state = view.stateAt(link.baseRevision);
  const item = link.entityId ? state.entities.get(link.entityId) : state.connections.get(link.connectionId!);
  if (!item) throw new Error(`Map link ${link.id} has no snapshot item at revision ${link.baseRevision}`);
  const connections = directConnections(item, state, view);
  return { number, revision: link.baseRevision, operation: link.operation as MapContextTarget["operation"], intent: link.intent, item, changed: state.changedIds.has(item.id), place: placeOf(item, connections[0]?.source, state.entities), files: "name" in item ? item.codeRefs : [], connections, guides: guidesOf(link, input.guides) };
}

function placeOf(item: MapEntity | MapConnection, source: MapEntity | undefined, entities: Map<string, MapEntity>) {
  const parentId = "name" in item ? item.parentId : source?.parentId ?? null;
  const parent = parentId ? entities.get(parentId) : undefined;
  return parent ? [parent.name] : ["System Design"];
}

function guidesOf(link: Link, guides: MapContextGuideRow[]): MapContextTarget["guides"] {
  if (!link.entityId) return [];
  return guides.filter((guide) => guide.entityId === link.entityId).map((guide) => ({ kind: guide.kind as "skill" | "rule" | "spec", name: guide.name, path: guide.path, otherPaths: guide.otherPaths }));
}
