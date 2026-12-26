import { describe, expect, it } from "vitest";
import { criteriaApprovalRequired } from "./automationEligibility";
import type { AutomationSituation } from "./automationSituationTypes";
import type { AutomationWorkFacts } from "./automationWorkFacts";

const DIRECT = { route: "direct", publication: null } as AutomationSituation;
const PENDING: AutomationWorkFacts = { planningApproved: true, workClosed: false, otherMachine: null, serviceRunning: true, pullRequestOpened: false, planProblem: null, criteria: "pending", reviewerRecorded: true };

describe("criteria approval requirement", () => {
  it("is required when approving the pending criteria is the only way to turn the automation on", () => {
    expect(criteriaApprovalRequired(DIRECT, PENDING)).toBe(true);
  });

  it.each<[string, Partial<AutomationWorkFacts>]>([
    ["approved criteria", { criteria: "approved" }],
    ["no criteria", { criteria: "missing" }],
    ["no recorded reviewer", { reviewerRecorded: false }],
    ["an offline service", { serviceRunning: false }],
    ["another machine", { otherMachine: "notebook" }],
    ["a closed work", { workClosed: true }],
    ["an opened pull request", { pullRequestOpened: true }],
    ["an unapproved planning", { planningApproved: false }],
  ])("is not required with %s", (_case, facts) => {
    expect(criteriaApprovalRequired(DIRECT, { ...PENDING, ...facts })).toBe(false);
  });

  it("is never required on the planned route", () => {
    expect(criteriaApprovalRequired({ ...DIRECT, route: "plan" }, PENDING)).toBe(false);
  });
});
