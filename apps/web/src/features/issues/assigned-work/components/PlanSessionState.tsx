import type { PlanItemView } from "../planContract";
import { forcedNote, planStateText } from "../planStateModel";
import type { TaskItem } from "../taskSetContract";
import { SessionTerminalButton } from "./SessionTerminalButton";

type Props = { item: PlanItemView; items: PlanItemView[]; tasks: TaskItem[] };

export function PlanSessionState({ item, items, tasks }: Props) {
  const note = forcedNote(item.forced);
  return (
    <div className="min-w-0 space-y-1.5 text-sm">
      <p role={item.state === "blocked" ? "status" : undefined} className="font-medium text-ink">{planStateText(item, tasks, items)}</p>
      {note ? <p className="text-xs text-ink-2">{note}</p> : null}
      <SessionTerminalButton sessionId={item.latestSessionId} />
    </div>
  );
}
