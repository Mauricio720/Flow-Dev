"use client";

import { useContext } from "react";
import type { TaskDetail } from "../contract";
import type { PlanningActions as Actions } from "../hooks/usePlanningActions";
import { otherMachineReaderNote } from "../machineCopy";
import { OtherMachineContext } from "../otherMachineContext";
import { READER_NOTE } from "../planningCopy";
import { planningEmptyCopy } from "../planningEmptyModel";
import { planningLifecycle } from "../planningModel";
import { PlanningDecisionView } from "./PlanningDecisionView";
import { PlanningRouteSelector } from "./PlanningRouteSelector";
import { StageEmptyState } from "./StageEmptyState";
import { WorktreeChoiceSection } from "./WorktreeChoiceSection";

export type PlanningPanelProps = { detail: TaskDetail; actions: Actions | null; choosing: boolean; onChoosingChange: (choosing: boolean) => void; onRefresh: () => void };

function RouteChoice({ detail, actions, onChoosingChange }: PlanningPanelProps & { actions: Actions }) {
  const decision = detail.planning.decision;
  if (!decision) return null;
  const finish = () => onChoosingChange(false);
  const cancel = () => { actions.setDraftRoute(null); finish(); };
  const save = (route: Parameters<Actions["saveRoute"]>[0]) => { void actions.saveRoute(route); finish(); };
  return <PlanningRouteSelector saved={decision.selectedRoute} busy={actions.command.phase === "sending"} onChoose={actions.setDraftRoute} onSave={save} onCancel={cancel} />;
}

export function PlanningDecisionPanel(props: PlanningPanelProps) {
  const { detail, actions, choosing, onRefresh } = props;
  const { decision, routeSwitch } = detail.planning;
  const otherMachine = useContext(OtherMachineContext);
  return (
    <section aria-label="Planejamento" className="flex flex-col gap-4">
      {decision ? <PlanningDecisionView decision={decision} lastOpened={detail.terminal.lastOpened ?? undefined} routeSwitch={routeSwitch} /> : <StageEmptyState {...planningEmptyCopy(detail.planning, actions === null)} />}
      {choosing && actions && <RouteChoice {...props} actions={actions} />}
      {planningLifecycle(detail.planning) === "approved" && <WorktreeChoiceSection detail={detail} canChoose={actions !== null} onSaved={actions?.refresh ?? onRefresh} />}
      {actions === null && <p className="text-sm text-ink-3">{otherMachine ? otherMachineReaderNote(otherMachine) : READER_NOTE}</p>}
    </section>
  );
}
