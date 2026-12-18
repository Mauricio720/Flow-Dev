import { trpc } from "@/lib/trpc/client";
import type { CriteriaDecisionInput, PermissionDecision, QuestionAnswers, RouteSwitchChoice, RouteSwitchDecision, SessionScope, TaskScope } from "./sessionContract";
import type { ReviewerChoice } from "./terminalContract";

export function fetchSessionTimeline(scope: SessionScope, after: string | undefined) {
  return trpc.tasks.session.timeline.query({ ...scope, after });
}

export function sendSessionMessage(scope: SessionScope, input: { content: string; requestKey: string }) {
  return trpc.tasks.session.send.mutate({ ...scope, ...input });
}

export function answerSessionQuestion(scope: TaskScope, input: { requestId: string; answers: QuestionAnswers }) {
  return trpc.tasks.session.answerQuestion.mutate({ projectId: scope.projectId, taskId: scope.taskId, ...input });
}

export function decideSessionPermission(scope: TaskScope, input: { requestId: string; decision: PermissionDecision; reason?: string }) {
  return trpc.tasks.session.decidePermission.mutate({ projectId: scope.projectId, taskId: scope.taskId, ...input });
}

export function decideRouteSwitch(scope: SessionScope, input: { proposalId: string; decision: RouteSwitchDecision; choice?: RouteSwitchChoice; reviewer?: ReviewerChoice; requestKey: string }) {
  return trpc.tasks.session.decideRouteSwitch.mutate({ ...scope, ...input });
}

export function decideCriteria(scope: SessionScope, input: CriteriaDecisionInput) {
  return trpc.tasks.session.decideCriteria.mutate({ ...scope, ...input });
}

export function interruptSession(scope: SessionScope) {
  return trpc.tasks.session.interrupt.mutate(scope);
}

export function endSession(scope: SessionScope) {
  return trpc.tasks.session.end.mutate(scope);
}
