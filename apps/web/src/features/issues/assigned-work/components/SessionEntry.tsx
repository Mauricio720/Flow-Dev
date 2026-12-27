import type { CriteriaEntry, RouteSwitchEntry, TimelineEntry } from "../sessionContract";
import type { CriteriaDecisionState } from "../hooks/useCriteriaDecision";
import type { RouteSwitchDecisionState } from "../hooks/useRouteSwitchDecision";
import type { SessionActions } from "../hooks/useSessionActions";
import { CriteriaAutomationAction } from "./CriteriaAutomationAction";
import { CriteriaCard } from "./CriteriaCard";
import { EventLine } from "./EventLine";
import { MessageLine } from "./MessageLine";
import { PermissionRequestCard } from "./PermissionRequestCard";
import { QuestionRequestCard } from "./QuestionRequestCard";
import { RouteSwitchCard } from "./RouteSwitchCard";

type Props = { entry: TimelineEntry; agent: string; canAnswer: boolean; actions: SessionActions; routeSwitch: RouteSwitchDecisionState; criteria: CriteriaDecisionState };

function RouteSwitchEntryCard({ entry, canAnswer, routeSwitch }: Pick<Props, "canAnswer" | "routeSwitch"> & { entry: RouteSwitchEntry }) {
  const { id } = entry.proposal;
  return <RouteSwitchCard proposal={entry.proposal} canDecide={canAnswer} pending={routeSwitch.pendingId === id} error={routeSwitch.errorFor(id)} agents={routeSwitch.agents} sessionChoice={routeSwitch.sessionChoice} onDecide={(decision, choice, reviewer) => void routeSwitch.decide(id, decision, { choice, reviewer })} />;
}

function CriteriaEntryCard({ entry, canAnswer, criteria }: Pick<Props, "canAnswer" | "criteria"> & { entry: CriteriaEntry }) {
  const { id } = entry.criteria;
  return <CriteriaCard criteria={entry.criteria} canDecide={canAnswer} pending={criteria.pendingId === id} error={criteria.errorFor(id)} onApprove={() => void criteria.approve(entry.criteria)} onAdjust={(adjustment) => void criteria.adjust(entry.criteria, adjustment)} extraAction={canAnswer ? <CriteriaAutomationAction criteria={entry.criteria} onSettled={criteria.settled} /> : null} />;
}

export function SessionEntry({ entry, agent, canAnswer, actions, routeSwitch, criteria }: Props) {
  if (entry.type === "message") return <MessageLine entry={entry} agent={agent} />;
  if (entry.type === "event") return <EventLine entry={entry} />;
  if (entry.type === "route_switch") return <RouteSwitchEntryCard entry={entry} canAnswer={canAnswer} routeSwitch={routeSwitch} />;
  if (entry.type === "acceptance_criteria") return <CriteriaEntryCard entry={entry} canAnswer={canAnswer} criteria={criteria} />;
  if (entry.type === "question") return <QuestionRequestCard entry={entry} agent={agent} canAnswer={canAnswer} busy={actions.busy} onAnswer={actions.answer} />;
  return <PermissionRequestCard entry={entry} agent={agent} canAnswer={canAnswer} busy={actions.busy} onDecide={actions.decide} />;
}
