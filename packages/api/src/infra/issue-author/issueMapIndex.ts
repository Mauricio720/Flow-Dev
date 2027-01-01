import type { GenerationMapEntry } from "../../application/issue-author/issueAuthorGateway";
import type { MapSnapshot } from "../../application/application-map/mapTypes";
import { mapPromptIndex } from "../application-map/mapPromptIndex";

const MAX_INDEX_BYTES = 100_000;
const MAX_RESPONSIBILITY = 200;

export function issueMapIndex(snapshot: MapSnapshot): { entries: GenerationMapEntry[]; bytes: number } {
  const references = mapPromptIndex(snapshot, new Set()).filter((reference) => reference.alias.startsWith("e") || reference.alias.startsWith("c"));
  let entries: GenerationMapEntry[] = [];
  for (const reference of references) {
    if (reference.kind === "entity") {
      const item = snapshot.entities.find((entity) => entity.id === reference.id);
      if (item) entries.push({ alias: reference.alias, kind: "entity", name: item.name, type: item.type, technology: item.technology, parent: references.find((entry) => entry.id === item.parentId)?.alias ?? null, responsibility: item.responsibility?.slice(0, MAX_RESPONSIBILITY) ?? null });
      continue;
    }
    const item = snapshot.connections.find((connection) => connection.id === reference.id);
    if (!item) continue;
    const source = references.find((entry) => entry.id === item.sourceId)?.alias ?? null;
    const target = references.find((entry) => entry.id === item.targetId)?.alias ?? null;
    const sourceName = snapshot.entities.find((entity) => entity.id === item.sourceId)?.name ?? "Origem";
    const targetName = snapshot.entities.find((entity) => entity.id === item.targetId)?.name ?? "Destino";
    entries.push({ alias: reference.alias, kind: "connection", name: `${sourceName} → ${targetName}`, type: item.type, source, target });
  }
  entries = capResponsibilities(entries);
  if (byteLength(entries) > MAX_INDEX_BYTES) entries = entries.map((entry) => entry.kind === "entity" ? { ...entry, responsibility: null } : entry);
  if (byteLength(entries) > MAX_INDEX_BYTES) entries = entries.filter((entry) => entry.kind !== "connection");
  return { entries, bytes: byteLength(entries) };
}

function capResponsibilities(entries: GenerationMapEntry[]) {
  return entries.map((entry) => entry.kind === "entity" && entry.responsibility ? { ...entry, responsibility: entry.responsibility.slice(0, MAX_RESPONSIBILITY) } : entry);
}
function byteLength(entries: GenerationMapEntry[]) { return Buffer.byteLength(JSON.stringify(entries), "utf8"); }
