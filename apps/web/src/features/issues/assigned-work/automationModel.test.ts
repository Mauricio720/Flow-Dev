import { describe, expect, it } from "vitest";
import { automationDataOf, automationOf } from "@/test/automation";
import { automationHeadline, isStaleRead, offersAutomation, offersAutomationButton, stageTabOf } from "./automationModel";

describe("automation model", () => {
  it("names the state, the stage and what is waiting for the operator", () => {
    expect(automationHeadline(automationOf({ stage: "review" }))).toBe("Automação em andamento · Revisão");
    expect(automationHeadline(automationOf({ stage: "qa", needsAnswer: true }))).toBe("Aguardando sua resposta");
    expect(automationHeadline(automationOf({ state: "paused", stage: "regression" }))).toBe("Automação pausada · Regressão");
    expect(automationHeadline(automationOf({ state: "completed", stage: "publication" }))).toBe("PR aberta");
  });

  it("offers the automation only while the work can be automated and has none active or concluded", () => {
    expect(offersAutomation(automationDataOf(null))).toBe(true);
    expect(offersAutomation(automationDataOf(null, { eligibility: { available: false, reason: "A PR já está aberta." } }))).toBe(false);
    expect(offersAutomation(automationDataOf(automationOf()))).toBe(false);
    expect(offersAutomation(automationDataOf(automationOf({ state: "paused" })))).toBe(false);
    expect(offersAutomation(automationDataOf(automationOf({ state: "completed" })))).toBe(false);
  });

  it("leaves the action to the criteria card while the criteria wait for approval", () => {
    const pending = automationDataOf(null, { route: "direct", requiresCriteriaApproval: true });
    expect(offersAutomation(pending)).toBe(true);
    expect(offersAutomationButton(pending)).toBe(false);
    expect(offersAutomationButton(automationDataOf(null, { route: "direct" }))).toBe(true);
    expect(offersAutomationButton(automationDataOf(null, { eligibility: { available: false, reason: "A PR já está aberta." } }))).toBe(false);
    expect(offersAutomationButton(null)).toBe(false);
  });

  it("sends the direct execution to the conversation and the other stages to their tabs", () => {
    expect(stageTabOf("execution", "direct")).toBeNull();
    expect(stageTabOf("execution", "plan")).toBe("tasks");
    expect(stageTabOf("review", "plan")).toBe("review");
  });

  it("ignores a read older than the automation already on screen", () => {
    const shown = automationDataOf(automationOf({ revision: 4 }));
    expect(isStaleRead(shown, automationDataOf(automationOf({ revision: 3 })))).toBe(true);
    expect(isStaleRead(shown, automationDataOf(automationOf({ revision: 5 })))).toBe(false);
    expect(isStaleRead(shown, automationDataOf(null))).toBe(false);
  });
});
