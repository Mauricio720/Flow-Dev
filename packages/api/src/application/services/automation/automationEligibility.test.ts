import { describe, expect, it } from "vitest";
import { criteriaApprovalRequired, planRequired } from "./automationEligibility";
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

describe("plan requirement", () => {
  const PLAN = { ...DIRECT, route: "plan" } as AutomationSituation;
  const UNDISTRIBUTED: AutomationWorkFacts = { ...PENDING, planProblem: "Distribua todas as tarefas nas sessões do plano. Falta: 04." };

  it("is required when the plan is the only thing that keeps the automation off", () => {
    expect(planRequired(PLAN, UNDISTRIBUTED)).toBe(true);
  });

  it.each<[string, AutomationSituation, Partial<AutomationWorkFacts>]>([
    ["a complete plan", PLAN, { planProblem: null }],
    ["an opened pull request", PLAN, { pullRequestOpened: true }],
    ["an offline service", PLAN, { serviceRunning: false }],
    ["direct execution", DIRECT, {}],
  ])("is not required with %s", (_case, situation, facts) => {
    expect(planRequired(situation, { ...UNDISTRIBUTED, ...facts })).toBe(false);
  });
});
