import type { MapSelection, MapView } from "../mapContract";
import { ROOT_LEVEL_NAME } from "../mapCopy";
import { levelExists } from "../mapLevels";
import { connectionName, entityName, findItem } from "../mapNames";
import { contextText } from "./chatCopy";
import type { ChatContext } from "./MapChat";

export function chatContext(map: MapView, levelId: string | null, selected: MapSelection): ChatContext {
  const level = levelId && levelExists(map, levelId) ? levelId : null;
  const levelName = level ? entityName(map, level) : ROOT_LEVEL_NAME;
  const item = selected && selected.kind !== "line" ? findItem(map, selected.id) : null;
  const name = item?.entity?.name ?? (item?.connection ? connectionName(map, item.connection) : null);
  const sent = name && selected && selected.kind !== "line" ? { kind: selected.kind, id: selected.id } : null;
  return { text: contextText(levelName, name ?? null), levelId: level, selected: sent };
}
