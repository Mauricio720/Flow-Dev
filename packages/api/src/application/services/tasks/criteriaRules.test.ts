import { describe, expect, it } from "vitest";
import { criteriaActions, criteriaState, evaluateCriteriaProposal, type CriteriaProposalFacts } from "./criteriaRules";

const eligible: CriteriaProposalFacts = { purpose: "route", sessionRoute: "direct_execution", sessionStatus: "running", switchConfirmedInSession: false, approvedPath: null, hasPendingProposal: false, blockValid: true };
const APPROVED_PATH = "docs/specs/login-sem-senha/criterios.md";

describe("criteria rules", () => {
  it("V-02a accepts an active direct route session without approval", () => {
    expect(evaluateCriteriaProposal(eligible)).toEqual({ kind: "accept" });
  });

  it.each(["generate_tasks", "plan_item", "review", "review_execute"] as const)("V-02b ignores a %s session", (purpose) => {
    expect(evaluateCriteriaProposal({ ...eligible, purpose })).toEqual({ kind: "ignore" });
  });

  it.each(["prd", "tech_spec"] as const)("V-02c discards a %s session without a confirmed switch", (sessionRoute) => {
    expect(evaluateCriteriaProposal({ ...eligible, sessionRoute })).toEqual({ kind: "discard", reason: "not_direct" });
  });

  it.each(["prd", "tech_spec"] as const)("V-02d accepts a %s session whose switch was confirmed in it", (sessionRoute) => {
    expect(evaluateCriteriaProposal({ ...eligible, sessionRoute, switchConfirmedInSession: true })).toEqual({ kind: "accept" });
  });

  it("V-02e discards when the current decision already has approved criteria", () => {
    expect(evaluateCriteriaProposal({ ...eligible, approvedPath: APPROVED_PATH })).toEqual({ kind: "discard", reason: "already_approved", approvedPath: APPROVED_PATH });
  });

  it.each(["ended", "launch_failed"] as const)("V-02f ignores new proposals and expires a pending one when the session is %s", (sessionStatus) => {
    expect(evaluateCriteriaProposal({ ...eligible, sessionStatus })).toEqual({ kind: "ignore" });
    expect(criteriaState("pending", sessionStatus)).toBe("expired");
    expect(criteriaActions(criteriaState("pending", sessionStatus))).toEqual([]);
  });

  it("V-02g keeps a pending proposal decidable while the session is interrupted", () => {
    expect(evaluateCriteriaProposal({ ...eligible, sessionStatus: "interrupted" })).toEqual({ kind: "accept" });
    expect(criteriaState("pending", "interrupted")).toBe("pending");
    expect(criteriaActions(criteriaState("pending", "interrupted"))).toEqual(["approve", "adjust"]);
  });

  it.each([["pending", "running", "pending", ["approve", "adjust"]], ["approved", "running", "approved", []], ["adjust_requested", "running", "adjust_requested", []], ["approved", "ended", "approved", []], ["adjust_requested", "launch_failed", "adjust_requested", []]] as const)("V-02h %s with a %s session is %s", (status, sessionStatus, state, actions) => {
    expect(criteriaState(status, sessionStatus)).toBe(state);
    expect(criteriaActions(criteriaState(status, sessionStatus))).toEqual(actions);
  });

  it("ignores a repeated block while a proposal is pending and reports malformed blocks of eligible sessions", () => {
    expect(evaluateCriteriaProposal({ ...eligible, hasPendingProposal: true })).toEqual({ kind: "ignore" });
    expect(evaluateCriteriaProposal({ ...eligible, blockValid: false })).toEqual({ kind: "discard", reason: "malformed" });
  });
});
