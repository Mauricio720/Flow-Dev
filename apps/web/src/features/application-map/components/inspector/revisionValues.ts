import { CONNECTION_TYPE_LABELS, ENTITY_STATE_LABELS, ENTITY_TYPE_LABELS } from "../../flowLabels";
import type { MapRevision, MapView } from "../../mapContract";
import { ROOT_LEVEL_NAME } from "../../mapCopy";
import { entityName } from "../../mapNames";
import { DIRECTION_LABELS, FIELD_LABELS, NOT_INFORMED } from "./inspectorCopy";

type Field = keyof typeof FIELD_LABELS;
type CodeRefs = { path: string; symbol: string | null }[];

const TYPE_LABELS: Record<string, string> = { ...ENTITY_TYPE_LABELS, ...CONNECTION_TYPE_LABELS };
const ENTITY_FIELDS: Field[] = ["parentId", "sourceId", "targetId"];

export function codeRefText(codeRefs: CodeRefs) {
  return codeRefs.map(({ path, symbol }) => (symbol ? `${path} · ${symbol}` : path)).join(", ");
}

function fieldText(map: MapView, field: Field, value: unknown) {
  if (field === "parentId") return value ? entityName(map, String(value)) : ROOT_LEVEL_NAME;
  if (field === "codeRefs") return codeRefText((value ?? []) as CodeRefs) || NOT_INFORMED;
  if (value === null || value === undefined || value === "") return NOT_INFORMED;
  if (ENTITY_FIELDS.includes(field)) return entityName(map, String(value));
  if (field === "type") return TYPE_LABELS[String(value)] ?? String(value);
  if (field === "state") return ENTITY_STATE_LABELS[value as keyof typeof ENTITY_STATE_LABELS] ?? String(value);
  if (field === "direction") return DIRECTION_LABELS[String(value)] ?? String(value);
  return String(value);
}

export function revisionChanges(map: MapView, { action, before, after }: MapRevision) {
  if (action !== "updated" || !before || !after) return [];
  const fields = Object.keys(FIELD_LABELS) as Field[];
  return fields.filter((field) => JSON.stringify(before[field]) !== JSON.stringify(after[field])).map((field) => ({ field, label: FIELD_LABELS[field], before: fieldText(map, field, before[field]), after: fieldText(map, field, after[field]) }));
}
