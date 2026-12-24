import { describe, expect, it } from "vitest";
import { AccountCandidatePicker } from "./accountCandidatePicker";
import { headroomOf } from "./accountExhaustion";
import { failedReading, HOUR_MS, NOW, reading, window } from "./accountCandidatePickerSupport";

const picker = new AccountCandidatePicker();
const AFTER_RESET = new Date("2026-12-17T18:05:00.000Z");

describe("exhaustion of the last reading", () => {
  it("V-01a treats a 100% window with a future reset as exhausted", () => {
    expect(picker.isExhausted(reading({ accountId: "a", windows: [window(100)] }), NOW)).toBe(true);
  });

  it("V-01b stops treating it as exhausted once the reset has passed", () => {
    expect(picker.isExhausted(reading({ accountId: "a", windows: [window(100)] }), AFTER_RESET)).toBe(false);
  });

  it("V-01c trusts a 100% window without reset for 5 hours only", () => {
    const stale = reading({ accountId: "a", windows: [window(100, null)], readAt: new Date(NOW.getTime() - 6 * HOUR_MS) });
    const recent = reading({ accountId: "a", windows: [window(100, null)], readAt: new Date(NOW.getTime() - 4 * HOUR_MS) });
    expect(picker.isExhausted(stale, NOW)).toBe(false);
    expect(picker.isExhausted(recent, NOW)).toBe(true);
  });

  it("V-01d never treats a missing or failed reading as exhausted and computes the headroom", () => {
    expect(picker.isExhausted(undefined, NOW)).toBe(false);
    expect(picker.isExhausted(failedReading("a"), NOW)).toBe(false);
    expect(headroomOf(failedReading("a"))).toBeNull();
    expect(headroomOf(reading({ accountId: "a", windows: [window(40), window(20)] }))).toBe(60);
  });
});
