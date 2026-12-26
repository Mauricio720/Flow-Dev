import { describe, expect, it } from "vitest";
import { automationView } from "./automationView";
import type { AutomationRecord } from "../../database/dao/automationDao";

const paused = (pauseCode: string, stage: string) => ({ state: "paused", stage, pauseCode, pauseReason: "motivo", pausedBy: null, createdAt: new Date(), updatedAt: new Date(), endedAt: null }) as unknown as AutomationRecord;

describe("automation view pause shortcut", () => {
  it.each([["caveats", "review"], ["caveats", "qa"], ["round_limit", "regression"], ["round_limit", "execution"], ["criteria_blocked", "execution"]])("points %s on %s to the stage", (code, stage) => {
    expect(automationView(paused(code, stage)).pause?.decideAt).toBe(stage);
  });
  it.each([["stage_failed", "review"], ["usage_limit", "qa"], ["stage_stopped", "regression"], ["plan_waiting", "execution"], ["round_limit", "review"], ["operator", "review"], ["work_changed", "qa"]])("keeps resume for %s on %s", (code, stage) => {
    expect(automationView(paused(code, stage)).pause?.decideAt).toBeNull();
  });
});
