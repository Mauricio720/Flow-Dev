import { beforeAll, describe, expect, it } from "vitest";
import { formatPercent, formatResetsAt, spokenWindow } from "./usageLimitsCopy";

const NOW = new Date("2026-12-16T19:02:00.000Z");

beforeAll(() => { process.env.TZ = "America/Sao_Paulo"; });

describe("V-10a reset time in the browser time zone", () => {
  it.each([
    ["2026-12-16T21:49:00.000Z", "hoje às 18:49"],
    ["2026-12-17T12:00:00.000Z", "amanhã às 09:00"],
    ["2026-12-22T13:59:00.000Z", "ter., 22/12 às 10:59"],
    ["2026-12-17T02:30:00.000Z", "hoje às 23:30"],
  ])("formats %s as %s", (resetsAt, expected) => {
    expect(formatResetsAt(resetsAt, NOW)).toBe(expected);
  });

  it("drops the reset part when there is no time", () => {
    expect(formatResetsAt(null, NOW)).toBeNull();
    expect(spokenWindow({ label: "Semana", usedPercent: 18, resetsAt: null, minutes: 10_080 })).toBe("Semana, 18% usado");
  });
});

describe("V-10b percent", () => {
  it.each([[99, "99%"], [99.6, "99%"], [130, "100%"], [-3, "0%"]])("shows %s as %s", (value, expected) => {
    expect(formatPercent(value)).toBe(expected);
  });
});
