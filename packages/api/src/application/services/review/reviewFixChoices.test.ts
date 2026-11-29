import { describe, expect, it } from "vitest";
import { fixDefaults, resolveBatchChoice } from "./reviewFixChoices";

const DEFAULT = { agent: "claude" as const, model: "opus", effort: "high" };
const OWN = { agent: "claude" as const, model: "sonnet", effort: "low" };
const FIXES = { default: DEFAULT, byType: [{ type: "refactor" as const, choice: OWN }] };

describe("review fix choices", () => {
  it("V-02a resolves a type with its own choice", () => {
    expect(resolveBatchChoice({ label: "refactor", fixes: FIXES })).toEqual(OWN);
  });
  it("V-02b uses the default for an unselected or unknown type", () => {
    expect(resolveBatchChoice({ label: "backend", fixes: FIXES })).toEqual(DEFAULT);
    expect(resolveBatchChoice({ label: "database", fixes: FIXES })).toEqual(DEFAULT);
  });
  it("V-02c always uses the default for the whole report", () => {
    expect(resolveBatchChoice({ label: "(padrão)", fixes: FIXES })).toEqual(DEFAULT);
  });
  it("V-02d defaults to Claude Opus Max and falls back to a legacy executor", () => {
    expect(fixDefaults({ lastCycle: null })).toEqual({ default: { agent: "claude", model: "opus", effort: "max" }, byType: [] });
    expect(fixDefaults({ lastCycle: { executor: DEFAULT } }).default).toEqual(DEFAULT);
  });
  it("V-02e keeps only chosen labels and the latest cycle default", () => {
    expect(fixDefaults({ lastCycle: { executor: { agent: "codex", model: "gpt-5", effort: "high" } }, labels: [{ label: "refactor", agent: "claude", model: "sonnet", effort: "low", chosen: true }, { label: "database", agent: "codex", model: "gpt-5", effort: "low", chosen: false }] })).toEqual({ default: { agent: "codex", model: "gpt-5", effort: "high" }, byType: [{ type: "refactor", choice: OWN }] });
  });
  it("V-02f returns chosen types in FIX_TYPES order", () => {
    const labels = [
      { label: "refactor", agent: "claude" as const, model: "sonnet", effort: "low", chosen: true },
      { label: "frontend", agent: "codex" as const, model: "gpt-5", effort: "high", chosen: true },
    ];
    expect(fixDefaults({ lastCycle: null, labels }).byType.map(({ type }) => type)).toEqual(["frontend", "refactor"]);
  });
});
