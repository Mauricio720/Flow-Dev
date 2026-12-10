import { describe, expect, it } from "vitest";
import { manualTestPrompt, manualTestReportPath } from "./manualTestPrompt";

describe("manual test prompt", () => {
  it("includes the issue, implementation context, task path, report path and skill without environment values", () => {
    const prompt = manualTestPrompt({
      guideId: "11111111-1111-4111-8111-111111111111",
      issue: { number: 41, title: "Adicionar filtro", body: "Filtrar itens por estado." },
      folder: "/work/issue-41",
      route: "PRD",
      baseBranch: "main",
      specPath: "docs/specs/filtro/spec.md",
      criteriaPath: null,
      tasksFolder: "docs/specs/filtro",
    });
    expect(prompt).toContain("Issue #41 — Adicionar filtro");
    expect(prompt).toContain("Branch base: main");
    expect(prompt).toContain("Pasta das tarefas: docs/specs/filtro");
    expect(prompt).toContain(".flow-spec/teste-manual/11111111-1111-4111-8111-111111111111.md");
    expect(prompt).toContain("/flow-dev:manual-test-guide");
    expect(prompt).not.toContain("SECRET_ENV_VALUE");
    expect(manualTestReportPath("id")).toBe(".flow-spec/teste-manual/id.md");
  });
});
