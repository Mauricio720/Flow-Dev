import { describe, expect, it } from "vitest";
import type { ExperienceContentV2 } from "../contract/content";
import { literalPanes } from "./literalPanes";

describe("literalPanes", () => {
  it("MC V-03i recognizes source code despite different indentation and rejects changed text", () => {
    const pane = (text: string) => ({ title: "Código", verdict: "neutral" as const, body: null, unitIds: ["u1"], code: { language: "ts", lines: [{ text, change: null, note: null }] } });
    const content = { version: 2, units: [], plan: null, sections: [{ id: "s1", title: null, opening: false, layout: "wide", modules: [{ id: "m1", questionId: "q1", title: "Compare", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "comparison", axis: "alternatives", panes: [pane("  const total = 3;"), pane("const total = 4;")], aspects: [] }] }] } as ExperienceContentV2;
    expect(literalPanes(content, [{ path: "code.ts", text: "if (active) {\nconst total = 3;\n}" }])).toEqual(["m1:0"]);
  });

  it("MC V-03i matches a complete consecutive excerpt in one file and ignores indentation and blank lines", () => {
    const pane = (lines: string[]) => ({ title: "Código", verdict: "neutral" as const, body: null, unitIds: ["u1"], code: { language: "ts", lines: lines.map((text) => ({ text, change: null, note: null })) } });
    const content = (lines: string[]) => ({ version: 2, units: [], plan: null, sections: [{ id: "s1", title: null, opening: false, layout: "wide", modules: [{ id: "m1", questionId: "q1", title: "Código", unitIds: ["u1"], emphasis: "standard", depth: "essential", type: "code", pane: pane(lines), aspects: [] }] }] } as ExperienceContentV2);
    expect(literalPanes(content(["if (ready) {", "", "  start();"]), [{ path: "a.ts", text: "  if (ready) {\n\nstart();\n}" }])).toEqual(["m1:0"]);
    expect(literalPanes(content(["alpha", "beta"]), [{ path: "a.ts", text: "alpha" }, { path: "b.ts", text: "beta" }])).toEqual([]);
    expect(literalPanes(content(["beta", "alpha"]), [{ path: "a.ts", text: "alpha\nbeta" }])).toEqual([]);
  });
});
