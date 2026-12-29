import type { TaskDetail } from "../contract";
import type { PlanBoard } from "../hooks/usePlanBoard";
import type { PlanEditHandlers } from "../planEditHandlers";
import type { EditableItem, EditablePlan, PlanView } from "../planContract";
import { PLAN_LIST_LABEL } from "../planCopy";
import type { TaskItem } from "../taskSetContract";
import { PlanSessionAfterField } from "./PlanSessionAfterField";
import { PlanSessionCard } from "./PlanSessionCard";
import { PlanSessionConditions } from "./PlanSessionConditions";
import { PlanSessionFooter } from "./PlanSessionFooter";
import { PlanSessionOrderActions } from "./PlanSessionOrderActions";

type Props = { view: PlanView; plan: EditablePlan; tasks: TaskItem[]; detail: TaskDetail; board: PlanBoard; canStart: boolean; edits: PlanEditHandlers; onOpened: () => Promise<void> };
type OptionsProps = { item: EditableItem; position: number; plan: EditablePlan; edits: PlanEditHandlers };

function SessionOptions({ item, position, plan, edits }: OptionsProps) {
  return (
    <>
      <PlanSessionAfterField item={item} position={position} plan={plan} onChange={(after) => edits.setAfter(item.key, after)} />
      <PlanSessionOrderActions position={position} total={plan.items.length} onMove={(to) => edits.moveSession(item.key, to)} onRemove={() => edits.removeSession(item.key)} />
    </>
  );
}

export function PlanSessionList({ view, plan, tasks, detail, board, canStart, edits, onOpened }: Props) {
  return (
    <ol aria-label={PLAN_LIST_LABEL} className="space-y-3 empty:hidden">
      {plan.items.map((item, index) => {
        const position = index + 1;
        const saved = view.items.find((candidate) => candidate.id === item.id);
        const options = <SessionOptions item={item} position={position} plan={plan} edits={edits} />;
        const conditions = <PlanSessionConditions item={item} plan={plan} tasks={tasks} saved={saved} />;
        return (
          <PlanSessionCard key={item.key} position={position} item={item} tasks={tasks} agents={view.agents} board={board} edits={edits} options={options} conditions={conditions}>
            <PlanSessionFooter saved={saved} items={view.items} tasks={tasks} detail={detail} canStart={canStart} onOpened={onOpened} />
          </PlanSessionCard>
        );
      })}
    </ol>
  );
}
