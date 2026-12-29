import type { PlanBoard } from "../hooks/usePlanBoard";
import { NOTHING_LOOSE } from "../planBoardCopy";
import { isLocked } from "../planBoardModel";
import { writeDrag } from "../planDragData";
import { placeOf } from "../planSelectionModel";
import type { TaskItem } from "../taskSetContract";
import { TASKS_LIST_LABEL } from "../taskSetCopy";
import { TaskRow, type TaskPick } from "./TaskRow";

type Props = { board: PlanBoard; onOpen: (artifactId: string) => void };

function pickOf(board: PlanBoard, task: TaskItem): TaskPick | null {
  const { plan, editable, selected } = board;
  if (!plan || !editable) return null;
  const taskIds = board.dragged(task.id);
  const fromSession = taskIds.some((taskId) => placeOf(plan, taskId).kind === "item");
  return { checked: selected.includes(task.id), locked: isLocked(plan, task.id), onToggle: () => board.toggle(task.id), onDragStart: (event) => writeDrag(event, { kind: "tasks", taskIds, fromSession }) };
}

export function TaskList({ board, onOpen }: Props) {
  if (board.visible.length === 0) return <p className="px-4 py-6 text-sm text-ink-2">{NOTHING_LOOSE}</p>;
  return (
    <ul aria-label={TASKS_LIST_LABEL} tabIndex={-1} className="min-h-0 divide-y divide-line lg:overflow-y-auto lg:overscroll-contain">
      {board.visible.map((task) => <TaskRow key={task.id} task={task} place={board.plan ? placeOf(board.plan, task.id) : null} pick={pickOf(board, task)} onOpen={onOpen} />)}
    </ul>
  );
}
