import { describe, expect, it } from "vitest";
import { splitAgentText } from "./agentTextSplit";

describe("splitAgentText", () => {
  it("returns the verdict and report body from a flat frontmatter report", () => {
    const raw = `---\ntitle: "Revisão de conformidade 002: Aba Teste manual (Issue #41)"\ntype: chore\ncomplexity: low\nverdict: APROVADO COM RESSALVAS\nlotes: 1\n---\n# Revisão de conformidade 002\n\nRelatório.`;
    const result = splitAgentText(raw);
    expect(result.verdict).toBe("APROVADO COM RESSALVAS");
    expect(result.body).toBe("# Revisão de conformidade 002\n\nRelatório.");
    expect(result.body).not.toMatch(/^(title|type|complexity|lotes):/m);
  });

  it("keeps input without frontmatter unchanged", () => {
    const raw = "# Relatório\n\nSem frontmatter.";
    expect(splitAgentText(raw)).toEqual({ verdict: null, body: raw });
  });

  it("removes frontmatter when it has no verdict", () => {
    const result = splitAgentText("---\ntitle: Relatório\ntype: chore\n---\n# Corpo");
    expect(result).toEqual({ verdict: null, body: "# Corpo" });
  });
});
