import { describe, expect, it } from "vitest";
import { regressionIntegrationPrompt } from "./regressionIntegrationPrompt";
import { readRegressionStage } from "./regressionStageValidation";
import { readIntegrationReport } from "../integrationReport";

const AT = new Date("2026-12-29T12:00:00Z");
const blocksOf = (prompt: string) => [...prompt.matchAll(/^```\n([\s\S]*?)^```$/gm)].map((match) => match[1]!);

function stageFrom(folder: string, content: string) {
  const path = folder ? `${folder}/regressao/etapa.md` : "regressao/etapa.md";
  const report = folder ? `${folder}/regressao/integracao-abc.md` : "regressao/integracao-abc.md";
  const later = new Date(AT.getTime() + 1000);
  return readRegressionStage({ role: "integrate", folder, stepStartedAt: AT, sessionId: "s", edits: [], modifiedAt: { [path]: later, [report]: later }, content, reportContent: "relatório", previousReportPaths: [], integrationReportPath: report });
}

describe("regressionIntegrationPrompt", () => {
  it("V-06a preserves intent, asks before business choices and forbids commits or branch changes", () => {
    const prompt = regressionIntegrationPrompt({ folder: "work", integrationId: "abc", baseBranch: "main", files: ["src/a.ts"], issueNumber: 42 });
    expect(prompt).toContain("Preserve a intenção dos dois lados");
    expect(prompt).toContain("pergunte na sessão");
    expect(prompt).toContain("Não crie commits nem troque de branch.");
  });
  it("V-06b identifies the base, each conflict, issue and report path", () => {
    const prompt = regressionIntegrationPrompt({ folder: "work", integrationId: "abc", baseBranch: "main", files: ["src/a.ts", "src/b.ts"], issueNumber: 42 });
    expect(prompt).toContain("base `main`");
    expect(prompt).toContain("- src/a.ts\n- src/b.ts");
    expect(prompt).toContain("Issue #42");
    expect(prompt).toContain("work/regressao/integracao-abc.md");
  });
  it("V-06c requires project regeneration commands and valid migration order", () => {
    const prompt = regressionIntegrationPrompt({ folder: "work", integrationId: "abc", baseBranch: "main", files: [], issueNumber: 42 });
    expect(prompt).toContain("usando os comandos do projeto");
    expect(prompt).toContain("mantenha a ordem e a numeração válidas");
  });
  it.each(["work", ""])("V-06d gives the exact stage and report lines the reader accepts with folder '%s'", (folder) => {
    const prompt = regressionIntegrationPrompt({ folder, integrationId: "abc", baseBranch: "main", files: ["src/a.ts"], issueNumber: 42 });
    const [report, integrated, blocked] = blocksOf(prompt);
    const reportPath = folder ? `${folder}/regressao/integracao-abc.md` : "regressao/integracao-abc.md";
    expect(integrated).toBe(`etapa: integrada\nrelatorio: ${reportPath}\n`);
    expect(blocked).toBe("etapa: bloqueada\nmotivo: <impedimento técnico>\n");
    expect(stageFrom(folder, integrated!)).toMatchObject({ ok: true, stage: "integrada", reportPath });
    expect(stageFrom(folder, blocked!)).toMatchObject({ ok: true, stage: "bloqueada", reason: "<impedimento técnico>" });
    expect(report).toMatch(/^## Conflitos\n/);
    expect(readIntegrationReport({ content: report!.replace("| caminho exato | trabalho, base ou combinado |", "| src/a.ts | combinado |"), files: ["src/a.ts"] })).toMatchObject({ ok: true });
    expect(prompt).not.toContain("`/regressao");
  });
});
