import type { EditableItem, EditablePlan, PlanItemView } from "../planContract";
import { orderConflictTexts, startsAfterText, waitsForTasksText } from "../planConditionsModel";
import type { TaskItem } from "../taskSetContract";
import { WarningIcon } from "@/components/icons";

type Props = { item: EditableItem; plan: EditablePlan; tasks: TaskItem[]; saved: PlanItemView | undefined };

const DONE_STATE = "done";

export function PlanSessionConditions({ item, plan, tasks, saved }: Props) {
  if (saved?.state === DONE_STATE) return null;
  const texts = [startsAfterText(item, plan), waitsForTasksText(item, plan, tasks)].filter((text): text is string => text !== null);
  const conflicts = orderConflictTexts(item, plan, tasks);
  if (texts.length + conflicts.length === 0) return null;
  return (
    <div className="space-y-2">
      {texts.map((text) => <p key={text} className="text-xs text-ink-2">{text}</p>)}
      {conflicts.map((text) => <p key={text} role="status" className="flex items-start gap-2 rounded-md bg-state-attention-wash px-3 py-2 text-sm text-state-attention-ink"><WarningIcon className="mt-0.5 shrink-0" />{text}</p>)}
    </div>
  );
}
