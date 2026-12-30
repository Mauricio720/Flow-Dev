import { describe, expect, it } from "vitest";
import { e2eWorkers, heavyCommandLimit, unitTestWorkers } from "./machineCapacity";

const gb = (amount: number) => amount * 1024 ** 3;

describe("machine capacity", () => {
  it.each([[7.6, 1, 1, 1], [15.5, 1, 1, 1], [31.3, 2, 2, 1], [62.7, 4, 4, 2]])("sizes a machine that reports %s GB", (total, heavy, unit, e2e) => {
    expect([heavyCommandLimit({}, gb(total)), unitTestWorkers(gb(total)), e2eWorkers(gb(total))]).toEqual([heavy, unit, e2e]);
  });

  it("accepts only a positive whole number as the configured limit", () => {
    expect(heavyCommandLimit({ FLOW_DEV_HEAVY_COMMANDS: "3" }, gb(8))).toBe(3);
    expect(heavyCommandLimit({ FLOW_DEV_HEAVY_COMMANDS: "0" }, gb(8))).toBe(1);
    expect(heavyCommandLimit({ FLOW_DEV_HEAVY_COMMANDS: "muitos" }, gb(8))).toBe(1);
  });
});
