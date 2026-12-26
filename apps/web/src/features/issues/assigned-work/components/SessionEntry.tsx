import { formatMoment } from "@/lib/tasks/formatMoment";
import { renderArtifactMarkdown } from "../artifactMarkdown";
import { EVENT_LABEL } from "../executionCopy";
import { MARKDOWN_FRAME } from "../markdownFrame";
import type { CriteriaEntry, MessageEntry, RouteSwitchEntry, TimelineEntry } from "../sessionContract";
import type { CriteriaDecisionState } from "../hooks/useCriteriaDecision";
import type { RouteSwitchDecisionState } from "../hooks/useRouteSwitchDecision";
import type { SessionActions } from "../hooks/useSessionActions";
import { assistantLabelFor, QUEUED_LABEL, UNDELIVERED_LABEL, USER_LABEL } from "../sessionCopy";
import { CriteriaAutomationAction } from "./CriteriaAutomationAction";
import { CriteriaCard } from "./CriteriaCard";
import { PermissionRequestCard } from "./PermissionRequestCard";
import { QuestionRequestCard } from "./QuestionRequestCard";
import { RouteSwitchCard } from "./RouteSwitchCard";

type Props = { entry: TimelineEntry; agent: string; canAnswer: boolean; actions: SessionActions; routeSwitch: RouteSwitchDecisionState; criteria: CriteriaDecisionState };

const SPEAKER = "text-xs font-semibold text-ink-3";

function Moment({ at }: { at: string }) {
  return <time dateTime={at} className="font-mono text-xs tabular-nums text-ink-3" suppressHydrationWarning>{formatMoment(at)}</time>;
}

function MessageLine({ entry, agent }: { entry: MessageEntry; agent: string }) {
  if (entry.role === "system") return <p className="text-sm italic text-ink-3 [overflow-wrap:anywhere]">{entry.content}</p>;
  const mine = entry.role === "user";
  return (
    <div className="space-y-1">
      <p className="flex items-baseline gap-2"><span className={SPEAKER}>{mine ? USER_LABEL : assistantLabelFor(agent)}</span><Moment at={entry.at} />{entry.queued && <span className="text-xs text-clarify-ink">{QUEUED_LABEL}</span>}{entry.undelivered && <span className="text-xs text-destructive">{UNDELIVERED_LABEL}</span>}</p>
      {mine ? <p className="whitespace-pre-wrap text-[15px] text-ink [overflow-wrap:anywhere]">{entry.content}</p> : <div className={MARKDOWN_FRAME} dangerouslySetInnerHTML={{ __html: renderArtifactMarkdown(entry.content) }} />}
    </div>
  );
}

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
  if (entry.type === "event") return <p className="flex gap-3 text-sm text-ink-3"><Moment at={entry.at} /><span className="[overflow-wrap:anywhere]">{EVENT_LABEL[entry.kind](entry.summary)}</span></p>;
  if (entry.type === "route_switch") return <RouteSwitchEntryCard entry={entry} canAnswer={canAnswer} routeSwitch={routeSwitch} />;
  if (entry.type === "acceptance_criteria") return <CriteriaEntryCard entry={entry} canAnswer={canAnswer} criteria={criteria} />;
  if (entry.type === "question") return <QuestionRequestCard entry={entry} agent={agent} canAnswer={canAnswer} busy={actions.busy} onAnswer={actions.answer} />;
  return <PermissionRequestCard entry={entry} agent={agent} canAnswer={canAnswer} busy={actions.busy} onDecide={actions.decide} />;
}
