import { describe, expect, it } from "vitest";
import { parseExecutionReviewBlock, reportPathFor, validateReportPath } from "./executionReviewBlock";

const CRITERIA_PATH = "docs/specs/login-sem-senha/criterios.md";
const block = (body: string) => `Revisão concluída.\n\n\`\`\`flow-dev-revisao-da-execucao\n${body}\n\`\`\``;

describe("execution review block", () => {
  it("V-02a accepts the closing block with the report path and strips it from the text", () => {
    const parsed = parseExecutionReviewBlock(block("arquivo: docs/specs/login-sem-senha/revisao.md"));
    expect(parsed.block).toEqual({ valid: true, path: "docs/specs/login-sem-senha/revisao.md" });
    expect(parsed.text).toBe("Revisão concluída.");
    expect(validateReportPath("docs/specs/login-sem-senha/revisao.md", CRITERIA_PATH)).toBeNull();
    expect(reportPathFor(CRITERIA_PATH)).toBe("docs/specs/login-sem-senha/revisao.md");
  });

  it("V-02b refuses a report outside the criteria folder", () => {
    expect(validateReportPath("docs/specs/outra/revisao.md", CRITERIA_PATH)).toBe("path_outside");
    expect(validateReportPath("../docs/specs/login-sem-senha/revisao.md", CRITERIA_PATH)).toBe("path_outside");
    expect(validateReportPath("/docs/specs/login-sem-senha/revisao.md", CRITERIA_PATH)).toBe("path_outside");
    expect(validateReportPath("docs/specs/login-sem-senha/outro.md", CRITERIA_PATH)).toBe("path_outside");
  });

  it("V-02b flags a fence without a path or with two blocks and ignores text without the fence", () => {
    expect(parseExecutionReviewBlock(block("sem caminho")).block).toEqual({ valid: false });
    const twice = `${block("arquivo: docs/specs/a/revisao.md")}\n${block("arquivo: docs/specs/a/revisao.md")}`;
    expect(parseExecutionReviewBlock(twice).block).toEqual({ valid: false });
    expect(parseExecutionReviewBlock("Só uma conversa, sem bloco.")).toEqual({ text: "Só uma conversa, sem bloco.", block: null });
  });
});
