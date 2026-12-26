import { describe, expect, it } from "vitest";
import { AutomationGuideGate } from "./automationGuideGate";

const trigger = (run: () => Promise<void> = async () => undefined) => ({ name: "manual_test_trigger", run });

describe("the gate that gives the manual test trigger its turn", () => {
  it("passes a start only after the trigger ran since it was first asked", async () => {
    const gate = new AutomationGuideGate();
    const watched = gate.watch(trigger());
    await watched.run();
    expect(gate.passed("review")).toBe(false);
    expect(gate.passed("review")).toBe(false);
    await watched.run();
    expect(gate.passed("review")).toBe(true);
    expect(gate.passed("review")).toBe(false);
    expect(watched.name).toBe("manual_test_trigger");
  });

  it("tracks each pending start on its own", async () => {
    const gate = new AutomationGuideGate();
    const watched = gate.watch(trigger());
    expect(gate.passed("review")).toBe(false);
    await watched.run();
    expect(gate.passed("qa")).toBe(false);
    expect(gate.passed("review")).toBe(true);
  });

  it("does not hold the automation for good when the trigger fails", async () => {
    const gate = new AutomationGuideGate();
    const watched = gate.watch(trigger(async () => { throw new Error("database unavailable"); }));
    expect(gate.passed("review")).toBe(false);
    await expect(watched.run()).rejects.toThrow("database unavailable");
    expect(gate.passed("review")).toBe(true);
  });
});
