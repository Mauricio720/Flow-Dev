import { describe, expect, it } from "vitest";
import { baseBranchProblem } from "./publicationBaseRules";
import { defaultChoice, issueReference, issueReferenceLabel, publicationBranch } from "./publicationDefaults";

describe("publication defaults", () => {
  it("uses Claude Opus Max until a prior publication choice exists", () => {
    expect(defaultChoice(null)).toEqual({ agent: "claude", model: "opus", effort: "max" });
    const previous = { agent: "codex", model: "gpt-5", effort: "high" } as const;
    expect(defaultChoice(previous)).toEqual(previous);
  });

  it("keeps a partial review open and closes a complete review", () => {
    expect(issueReference({ state: "approved", partial: true })).toBe("refs");
    expect(issueReferenceLabel("refs", 42)).toBe("Mantém a Issue #42 aberta");
    expect(issueReference({ state: "approved", partial: false })).toBe("closes");
    expect(issueReferenceLabel("closes", 42)).toBe("Fecha a Issue #42");
  });

  it("derives the publication branch from the Issue number", () => {
    expect(publicationBranch(42)).toBe("flow/issue-42");
  });

  it("rejects an empty, overlong, or published branch base", () => {
    expect(baseBranchProblem({ baseBranch: "", branch: "flow/issue-42" })).toBe("Informe a base do PR.");
    expect(baseBranchProblem({ baseBranch: "a".repeat(256), branch: "flow/issue-42" })).toBe("A base do PR deve ter no máximo 255 caracteres.");
    expect(baseBranchProblem({ baseBranch: "flow/issue-42", branch: "flow/issue-42" })).toBe("A base do PR não pode ser a branch publicada.");
    expect(baseBranchProblem({ baseBranch: "development", branch: "flow/issue-42" })).toBeNull();
  });
});
