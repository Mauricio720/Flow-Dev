import { FINAL_SESSION_STATUSES, isActiveSession, type TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import type { SessionPurposeKind } from "../../terminal/sessionPurposeKind";
import type { CriteriaAction, CriteriaDiscardReason, CriteriaState, CriteriaStatus } from "../../terminal/acceptanceCriteria";
import type { PlanningRoute } from "./planningContracts";

const ROUTE_PURPOSE: SessionPurposeKind = "route";
const DIRECT_ROUTE: PlanningRoute = "direct_execution";
const PENDING_ACTIONS: CriteriaAction[] = ["approve", "adjust"];

export type CriteriaProposalFacts = {
  purpose: SessionPurposeKind;
  sessionRoute: PlanningRoute;
  sessionStatus: TerminalSessionStatus;
  switchConfirmedInSession: boolean;
  approvedPath: string | null;
  hasPendingProposal: boolean;
  blockValid: boolean;
};
export type CriteriaProposalVerdict = { kind: "accept" } | { kind: "ignore" } | { kind: "discard"; reason: CriteriaDiscardReason; approvedPath?: string };

function isDirectSession(facts: CriteriaProposalFacts): boolean {
  return facts.sessionRoute === DIRECT_ROUTE || facts.switchConfirmedInSession;
}

export function evaluateCriteriaProposal(facts: CriteriaProposalFacts): CriteriaProposalVerdict {
  if (facts.purpose !== ROUTE_PURPOSE || !isActiveSession(facts.sessionStatus) || facts.hasPendingProposal) return { kind: "ignore" };
  if (!facts.blockValid) return { kind: "discard", reason: "malformed" };
  if (!isDirectSession(facts)) return { kind: "discard", reason: "not_direct" };
  if (facts.approvedPath) return { kind: "discard", reason: "already_approved", approvedPath: facts.approvedPath };
  return { kind: "accept" };
}

export function criteriaState(status: CriteriaStatus, sessionStatus: TerminalSessionStatus): CriteriaState {
  return status === "pending" && FINAL_SESSION_STATUSES.has(sessionStatus) ? "expired" : status;
}

export function criteriaActions(state: CriteriaState): CriteriaAction[] {
  return state === "pending" ? PENDING_ACTIONS : [];
}
