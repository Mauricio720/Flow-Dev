import { describe, expect, it } from "vitest";
import { automationRequestEvent } from "./automationRequestEvent";
import type { AutomationSituation } from "./automationSituationTypes";

const situationWith = (review: { state: string; round: number }) => ({ review, qa: null, regression: null }) as unknown as AutomationSituation;

describe("automation request event", () => {
  it("records the round and says which caveats the automation accepted", () => {
    const event = automationRequestEvent({ kind: "request", stage: "review", action: "accept" }, situationWith({ state: "caveats", round: 2 }));
    expect(event).toEqual({ kind: "accepted", stage: "review", round: 2, detail: "Ressalvas da Revisão aceitas pela automação", actorId: null });
  });
  it("records an approved acceptance without a caveats sentence", () => {
    const event = automationRequestEvent({ kind: "request", stage: "review", action: "accept" }, situationWith({ state: "approved", round: 1 }));
    expect(event).toEqual({ kind: "accepted", stage: "review", round: 1, detail: null, actorId: null });
  });
});
