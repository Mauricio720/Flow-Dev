import { CONNECTION_TYPE_LABELS } from "../../flowLabels";
import type { MapConnection, MapView } from "../../mapContract";
import { connectionName, entityName } from "../../mapNames";
import { Field } from "./Field";
import { DIRECTION_LABELS, FIELD_LABELS } from "./inspectorCopy";

export function ConnectionDetails({ map, connection }: { map: MapView; connection: MapConnection }) {
  return (
    <>
      <h2 className="text-[15px] font-semibold break-words text-ink">{connectionName(map, connection)}</h2>
      <dl className="space-y-2">
        <Field label={FIELD_LABELS.sourceId}>{entityName(map, connection.sourceId)}</Field>
        <Field label={FIELD_LABELS.targetId}>{entityName(map, connection.targetId)}</Field>
        <Field label={FIELD_LABELS.type}>{CONNECTION_TYPE_LABELS[connection.type]}</Field>
        <Field label={FIELD_LABELS.direction}>{DIRECTION_LABELS[connection.direction]}</Field>
        <Field label={FIELD_LABELS.protocol}>{connection.protocol}</Field>
        <Field label={FIELD_LABELS.evidence}>{connection.evidence}</Field>
        <Field label="ID" mono>{connection.id}</Field>
      </dl>
    </>
  );
}
