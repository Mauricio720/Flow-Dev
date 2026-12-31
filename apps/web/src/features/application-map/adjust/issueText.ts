import type { MapSelection, MapView } from "../mapContract";
import { ROOT_LEVEL_NAME } from "../mapCopy";
import { levelTrail } from "../mapLevels";
import { connectionName, findItem } from "../mapNames";
import { ISSUE_CONTEXT_TITLE } from "./adjustCopy";

type IssueTextInput = { map: MapView; levelId: string | null; selected: MapSelection; draft: string };

function selectedLines(map: MapView, selected: MapSelection) {
  if (!selected || selected.kind === "line") return [];
  const { entity, connection } = findItem(map, selected.id);
  if (connection) return [`- Item selecionado: ${connectionName(map, connection)}`];
  if (!entity) return [];
  const references = entity.codeRefs.map(({ path, symbol }) => `  - ${path}${symbol ? ` (${symbol})` : ""}`);
  return [`- Item selecionado: ${entity.name}`, ...(references.length ? ["- Referências a código:", ...references] : [])];
}

export function issueText({ map, levelId, selected, draft }: IssueTextInput) {
  const level = [ROOT_LEVEL_NAME, ...levelTrail(map, levelId).map((entity) => entity.name)].join(" / ");
  return [draft.trim(), "", ISSUE_CONTEXT_TITLE, `- Nível: ${level}`, ...selectedLines(map, selected)].join("\n");
}
