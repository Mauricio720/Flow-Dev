import { describe, expect, it } from "vitest";
import { durationText } from "./executionTimeCopy";

const MINUTE = 60_000;

describe("durationText", () => {
  it.each([
    [0, "menos de 1 min"],
    [MINUTE - 1, "menos de 1 min"],
    [MINUTE, "1 min"],
    [45 * MINUTE, "45 min"],
    [60 * MINUTE - 1, "59 min"],
    [60 * MINUTE, "1 h"],
    [132 * MINUTE, "2 h 12 min"],
    [1_590 * MINUTE, "26 h 30 min"],
  ])("CA-14 writes %i ms as %s", (ms, text) => {
    expect(durationText(ms)).toBe(text);
  });
});
