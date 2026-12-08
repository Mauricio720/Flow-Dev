import type { CriteriaDao, CriteriaProposalContext, CriteriaRecord } from "../../database/dao/criteriaDao";
import { CRITERIA_ADJUSTMENT_LIMIT, type CriteriaDecision, type CriteriaDiscardReason } from "../../terminal/acceptanceCriteria";
import { isActiveSession, type TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import { TaskError } from "../tasks/taskErrors";
import type { SessionMessageDao } from "../../terminal/sessionInteractionPorts";
import { evaluateCriteriaProposal } from "../tasks/criteriaRules";
import type { CriteriaBlock } from "./criteriaBlock";
import { criteriaAdjustMessage, criteriaApprovedMessage, criteriaDiscardMessage } from "./criteriaPromptCopy";
import { messageDerivedKey } from "./routeSwitchDiscardKey";
import type { SessionLog } from "./sessionLog";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";

const CRITERIA_DISCARD_NAMESPACE = Buffer.from("6ba7b8119dad11d180b400c04fd430c8", "hex");

export type CriteriaCapture = (sessionId: string, path: string) => Promise<void>;
export type CriteriaProposeInput = { sessionId: string; assistantMessageId: string; block: CriteriaBlock };
export type CriteriaProposeOutcome = { kind: "proposed"; criteriaId: string } | { kind: "ignored" } | { kind: "discarded"; reason: CriteriaDiscardReason };
export type CriteriaServiceDeps = { criteria: CriteriaDao; messages: Pick<SessionMessageDao, "insertUserMessage">; capture: CriteriaCapture; log: SessionLog; now: () => Date; notifications?: WorkNotificationRecorder };
export type CriteriaDecideInput = { record: CriteriaRecord; sessionStatus: TerminalSessionStatus; artifactVersion: number; decision: CriteriaDecision; adjustment?: string; actorId: string; requestKey: string };
export type CriteriaDecideResult = { record: CriteriaRecord; outcome: "decided" | "replayed" };
const DECIDE_ERRORS = { already_decided: "criteria_decided", stale_version: "criteria_changed", not_found: "criteria_not_found" } as const;
type Discard = { reason: CriteriaDiscardReason; path: string | null; approvedPath?: string };
type Accepted = { input: CriteriaProposeInput; context: CriteriaProposalContext; decisionId: string; path: string };

export class CriteriaService {
  constructor(private readonly deps: CriteriaServiceDeps) {}

  async propose(input: CriteriaProposeInput): Promise<CriteriaProposeOutcome> {
    const context = await this.deps.criteria.readProposalContext(input.sessionId);
    if (!context?.currentDecisionId) return { kind: "ignored" };
    const { session } = context;
    const verdict = evaluateCriteriaProposal({ purpose: session.purpose, sessionRoute: session.route, sessionStatus: session.status, switchConfirmedInSession: context.switchConfirmedInSession, approvedPath: context.approvedPath, hasPendingProposal: context.hasPendingProposal, blockValid: input.block.valid });
    const path = input.block.valid ? input.block.path : null;
    if (verdict.kind === "ignore") return { kind: "ignored" };
    if (verdict.kind === "discard") return this.discard(input, { reason: verdict.reason, path, approvedPath: verdict.approvedPath });
    return this.captureAndInsert({ input, context, decisionId: context.currentDecisionId, path: path as string });
  }

  async decide(input: CriteriaDecideInput): Promise<CriteriaDecideResult> {
    if (!isActiveSession(input.sessionStatus)) throw new TaskError("session_not_active");
    const adjustment = input.decision === "adjust" ? validAdjustment(input.adjustment) : null;
    const message = adjustment === null ? criteriaApprovedMessage(input.record.path) : criteriaAdjustMessage(input.record.path, adjustment);
    const result = await this.deps.criteria.decide({ criteriaId: input.record.id, sessionId: input.record.sessionId, artifactVersion: input.artifactVersion, decision: input.decision, adjustment, actorId: input.actorId, requestKey: input.requestKey, decidedAt: this.deps.now(), message });
    if (result.outcome !== "decided" && result.outcome !== "replayed") throw new TaskError(DECIDE_ERRORS[result.outcome]);
    if (!result.record) throw new TaskError("criteria_not_found");
    if (result.outcome === "decided") this.deps.log.info("criteria.decided", { criteriaId: result.record.id, sessionId: result.record.sessionId, decision: input.decision, actorId: input.actorId, version: result.record.artifactVersion });
    return { record: result.record, outcome: result.outcome };
  }

  private async captureAndInsert(accepted: Accepted): Promise<CriteriaProposeOutcome> {
    const { input, context, path } = accepted;
    await this.deps.capture(input.sessionId, path);
    const captured = await this.deps.criteria.capturedVersion(context.session.taskId, path);
    if (!captured) return this.discard(input, { reason: "not_found", path });
    const result = await this.deps.criteria.insertPending({ taskId: context.session.taskId, planningDecisionId: accepted.decisionId, sessionId: input.sessionId, path, artifactId: captured.artifactId, artifactVersion: captured.version, proposedAt: this.deps.now() });
    if (!result.created) return { kind: "ignored" };
    this.deps.log.info("criteria.proposed", { sessionId: input.sessionId, taskId: context.session.taskId, criteriaId: result.record.id, path, version: captured.version });
    const text = await this.deps.criteria.capturedContent(result.record);
    await this.deps.notifications?.record({ code: "EV-03", projectId: context.session.projectId, taskId: context.session.taskId, occurrence: result.record.id, refs: { criteriaId: result.record.id }, ...(text ? { detail: { kind: "text", text } } : {}) });
    return { kind: "proposed", criteriaId: result.record.id };
  }

  private async discard(input: CriteriaProposeInput, discard: Discard): Promise<CriteriaProposeOutcome> {
    const requestKey = messageDerivedKey(CRITERIA_DISCARD_NAMESPACE, input.assistantMessageId);
    await this.deps.messages.insertUserMessage({ sessionId: input.sessionId, content: criteriaDiscardMessage(discard), requestKey });
    this.deps.log.info("criteria.discarded", { sessionId: input.sessionId, reason: discard.reason });
    return { kind: "discarded", reason: discard.reason };
  }
}

function validAdjustment(adjustment: string | undefined): string {
  if (!adjustment?.trim() || adjustment.length > CRITERIA_ADJUSTMENT_LIMIT) throw new TaskError("criteria_adjustment_required");
  return adjustment;
}
