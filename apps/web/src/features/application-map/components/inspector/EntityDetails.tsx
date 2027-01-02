import { ENTITY_STATE_LABELS, ENTITY_TYPE_LABELS } from "../../flowLabels";
import type { MapEntity, MapView } from "../../mapContract";
import { ROOT_LEVEL_NAME } from "../../mapCopy";
import { entityName } from "../../mapNames";
import { ConnectionList } from "./ConnectionList";
import { EntityGuides } from "./EntityGuides";
import { Field } from "./Field";
import { CONNECTIONS_TITLE, FIELD_LABELS, NO_CONNECTIONS } from "./inspectorCopy";
import { codeRefText } from "./revisionValues";

type Props = { projectId: string; map: MapView; entity: MapEntity; onSelect: (connectionId: string) => void };

export function EntityDetails({ projectId, map, entity, onSelect }: Props) {
  const connections = map.connections.filter((item) => item.removedAt === null && (item.sourceId === entity.id || item.targetId === entity.id));
  return (
    <>
      <h2 className="text-[15px] font-semibold break-words text-ink">{entity.name}</h2>
      <dl className="space-y-2">
        <Field label={FIELD_LABELS.type}>{ENTITY_TYPE_LABELS[entity.type]}</Field>
        <Field label={FIELD_LABELS.state}>{ENTITY_STATE_LABELS[entity.state]}</Field>
        <Field label={FIELD_LABELS.parentId}>{entity.parentId ? entityName(map, entity.parentId) : ROOT_LEVEL_NAME}</Field>
        <Field label={FIELD_LABELS.technology}>{entity.technology}</Field>
        <Field label={FIELD_LABELS.responsibility}>{entity.responsibility}</Field>
        <Field label={FIELD_LABELS.codeRefs} mono>{codeRefText(entity.codeRefs)}</Field>
        <Field label="ID" mono>{entity.id}</Field>
      </dl>
      <section aria-label={CONNECTIONS_TITLE} className="space-y-1">
        <h3 className="text-xs text-ink-3">{CONNECTIONS_TITLE}</h3>
        {connections.length ? <ConnectionList map={map} connections={connections} onSelect={onSelect} /> : <p className="text-sm text-ink-2">{NO_CONNECTIONS}</p>}
      </section>
      <EntityGuides key={entity.id} projectId={projectId} entityId={entity.id} />
    </>
  );
}
