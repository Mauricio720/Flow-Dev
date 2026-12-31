import { and, eq, isNull } from "drizzle-orm";
import { MapError } from "../../../../application/application-map/mapErrors";
import type { MapChatContext } from "../../../../application/database/dao/mapChatDao";
import { mapEntities } from "../../schema";
import type { Tx } from "./mapChatClaimGuard";

export async function requireEmptyMap(tx: Tx, mapId: string) {
  const [active] = await tx.select({ id: mapEntities.id }).from(mapEntities).where(and(eq(mapEntities.mapId, mapId), isNull(mapEntities.removedAt))).limit(1);
  if (active) throw new MapError("map_not_empty", "O mapa já tem itens. A leitura do projeto só monta um mapa vazio.");
}

export function storedMapContext(value: unknown): MapChatContext {
  const { levelId, selected, kind } = value as MapChatContext;
  return kind ? { levelId, selected, kind } : { levelId, selected };
}
