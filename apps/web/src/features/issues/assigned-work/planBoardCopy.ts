import { STARTED_NOTE, sessionTitle } from "./planCopy";
import type { TaskPlace } from "./planSelectionModel";

export const FILTER_LABEL = "Filtrar tarefas";
export const FILTER_ALL = "Todas";
export const FILTER_LOOSE = "Sem sessão";
export const NOTHING_LOOSE = "Todas as tarefas estão em uma sessão.";
export const MOVE_BAR_LABEL = "Mover tarefas";
export const MOVE_TO_LABEL = "Mover para…";
export const TO_NO_SESSION = "Sem sessão";
export const SELECT_ALL_LABEL = "Selecionar todas";
export const SELECT_HINT = "Marque as tarefas que quer mover.";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export const selectTaskLabel = (number: string, title: string) => `Selecionar ${number} — ${title}`;
export const tasksText = (count: number) => plural(count, "tarefa", "tarefas");
export const selectedText = (count: number) => plural(count, "selecionada", "selecionadas");
export const movedToSessionText = (count: number, position: number) => `${plural(count, "tarefa movida", "tarefas movidas")} para a ${sessionTitle(position)}.`;
export const movedOutText = (count: number) => `${plural(count, "tarefa ficou", "tarefas ficaram")} sem sessão.`;

export function placeText(place: TaskPlace) {
  if (place.kind === "none") return TO_NO_SESSION;
  return place.started ? `${sessionTitle(place.position)} · ${STARTED_NOTE}` : sessionTitle(place.position);
}
