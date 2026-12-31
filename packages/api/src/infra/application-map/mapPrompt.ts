import type { MapSnapshot } from "../../application/application-map/mapTypes";
import type { ReadReference } from "../../application/application-map/mapReferences";
import type { MapChatContext } from "../../application/database/dao/mapChatDao";
import { describeMapIndex, mapPromptIndex, REMOVED_LIMIT } from "./mapPromptIndex";

export type MapPromptContext = { message: string; context: MapChatContext; snapshot: MapSnapshot; references: ReadReference[]; messages: { role: string; content: string }[]; revisions: unknown[]; removed: unknown[] };

export function buildMapPrompt(context: MapPromptContext): { prompt: string; references: ReadReference[] } {
  const recentIds = new Set(context.removed.slice(0, REMOVED_LIMIT).flatMap((item) => item && typeof item === "object" && "id" in item && typeof item.id === "string" ? [item.id] : []));
  const references = mapPromptIndex(context.snapshot, recentIds);
  const mapIndex = describeMapIndex(context.snapshot, references);
  const descriptions = new Map(mapIndex.map((item) => [item.id, item]));
  const removed = context.removed.slice(0, REMOVED_LIMIT).map((item) => {
    if (!item || typeof item !== "object" || !("id" in item) || typeof item.id !== "string") return item;
    return { ...item, ...descriptions.get(item.id) };
  });
  const data = { message: context.message, selected: context.context.selected, levelId: context.context.levelId, mapIndex, snapshot: focusedSnapshot(context.snapshot, context.context), conversation: context.messages.slice(-20), revisions: context.revisions.slice(0, 30), removed };
  return { prompt: `Solicitação da pessoa: analise os dados e responda com o contrato de saída.\n\n<DADOS_DO_MAPA_E_CONVERSA>\n${JSON.stringify(data)}\n</DADOS_DO_MAPA_E_CONVERSA>`, references };
}

function focusedSnapshot(snapshot: MapSnapshot, context: MapChatContext): MapSnapshot {
  const selectedId = context.selected?.kind === "entity" ? context.selected.id : null;
  const entities = snapshot.entities.filter((entity) => entity.removedAt === null && (entity.parentId === context.levelId || entity.id === context.levelId || entity.id === selectedId));
  const ids = new Set(entities.map((entity) => entity.id));
  if (context.selected?.kind === "connection") {
    const connection = snapshot.connections.find((item) => item.id === context.selected?.id && item.removedAt === null);
    if (connection) { ids.add(connection.sourceId); ids.add(connection.targetId); }
  }
  const expandedEntities = snapshot.entities.filter((entity) => ids.has(entity.id));
  const connections = snapshot.connections.filter((connection) => connection.removedAt === null && (ids.has(connection.sourceId) || ids.has(connection.targetId) || connection.id === context.selected?.id));
  return { ...snapshot, entities: expandedEntities, connections, positions: snapshot.positions.filter((position) => ids.has(position.entityId)) };
}
