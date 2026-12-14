import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reviewReportSummary } from "./reviewReportSummary";

const fixture = (name: string) => readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
const publicReport = fixture("publicacao-review-001.md");
const directReport = fixture("direct-review-003.md");
const MIXED_FINDINGS = [
  "## Veredito: REPROVADO", "", "Motivo curto.", "", "## Achados", "",
  "### M-2 (Menor) — Segundo menor", "- **Problema:** texto do menor 2.",
  "### M-1 (Menor) — Primeiro menor", "- **Onde:** `a.ts:1`",
  "### B-1 (Bloqueante, fora do código) — Quebra o login", "- **Onde:** `b.ts:2` — \"trecho\"", "- **Contra:** REQ-001", "- **Problema:** o login falha.", "- **Correção esperada:** o login passa.",
  "### I-1 (Importante) — Teste oco", "- **Correção esperada:** asserção real.",
  "## Prompt de correção", "### Lote 1 — Login · backend · high",
].join("\n");

const TASK_GROUPED_FINDINGS = [
  "## Veredito: REPROVADO", "", "Motivo.", "", "## Achados por tarefa", "",
  "### B-1 (Bloqueante) · task_03 / 03.1 — Sessão publicada cedo", "- **Problema:** publica antes do prompt.",
  "### I-1 (Importante) · task_05 / 05.2 — Latência", "- **Correção esperada:** medir.",
  "### I-2 (Importante) · task_05/05.1–05.2 e task_03/03.3 — Pedido sobrevive ao encerramento", "- **Onde:** `a.ts:1`",
  "### I-3 (Importante) · task_04/04.3 e task_05/05.2: Encerrar antes do claim", "- **Onde:** `b.ts:2`",
  "### M-1 (Menor) · task_04 (04.3, 04.4) e task_05 (05.3) — Parar o serviço — de verdade",
  "## Prompt de correção",
].join("\n");

describe("reviewReportSummary findings", () => {
  it("CA-03 reads every finding with id, severity, title and its parts, nested lists included", () => {
    const { findings } = reviewReportSummary(publicReport);
    expect(findings.map(({ id, severity }) => `${id}:${severity}`)).toEqual(["B-1:blocking", "I-1:important", "I-2:important", "M-1:minor", "M-2:minor", "M-3:minor", "M-4:minor"]);
    const [blocking] = findings;
    expect(blocking!.title).toBe("sem worktree, a origem não é registrada e a base não vem da branch atual");
    expect(blocking!.where).toMatch(/^- `packages\/api\/src\/infra\/worktrees\/gitCheckoutBranchPreparer\.ts:17-18`/);
    expect(blocking!.where).toContain("\n- `packages/api/src/application/services/publication/publicationStageLoader.ts:37`");
    expect(blocking!.problem).toMatch(/^- Num trabalho sem worktree/);
    expect(blocking!.fix).toMatch(/^- `prepare`, ao criar a branch/);
    expect(blocking!.where).not.toContain("REQ-011");
  });

  it("CA-03 orders by severity and keeps the report order inside each severity", () => {
    const { findings } = reviewReportSummary(MIXED_FINDINGS);
    expect(findings.map((finding) => finding.id)).toEqual(["B-1", "I-1", "M-2", "M-1"]);
    expect(findings[0]).toEqual({ id: "B-1", severity: "blocking", title: "Quebra o login", where: "`b.ts:2` — \"trecho\"", problem: "o login falha.", fix: "o login passa." });
  });

  it("CA-03 CA-07 leaves out the parts a finding does not have", () => {
    const { findings } = reviewReportSummary(MIXED_FINDINGS);
    expect(findings.find((finding) => finding.id === "M-2")).toMatchObject({ where: null, problem: "texto do menor 2.", fix: null });
    expect(findings.find((finding) => finding.id === "I-1")).toMatchObject({ where: null, problem: null, fix: "asserção real." });
    expect(reviewReportSummary(publicReport).findings.find((finding) => finding.id === "M-1")).toMatchObject({ problem: null });
  });

  it("CA-03 counts only the findings under Achados", () => {
    expect(reviewReportSummary(directReport).findings.map((finding) => finding.id)).toEqual(["M-1"]);
  });

  it("CA-02 CA-03 reads findings grouped by task with a task reference after the severity", () => {
    const { findings } = reviewReportSummary(TASK_GROUPED_FINDINGS);
    expect(findings.map(({ id, title }) => `${id}:${title}`)).toEqual([
      "B-1:Sessão publicada cedo",
      "I-1:Latência",
      "I-2:Pedido sobrevive ao encerramento",
      "I-3:Encerrar antes do claim",
      "M-1:Parar o serviço — de verdade",
    ]);
    expect(findings[0]).toMatchObject({ severity: "blocking", problem: "publica antes do prompt." });
  });

  it("CA-03 skips an earlier Achados section that has no findings and reads the next one", () => {
    const report = "## Veredito: REPROVADO\n\nMotivo.\n\n## Achados da review-001: situação\n\n| id | situação |\n|---|---|\n| B-1 | corrigido |\n\n## Achados\n\n### I-1 (Importante): Ainda aberto\n- **Problema:** texto.\n";
    expect(reviewReportSummary(report).findings.map((finding) => finding.id)).toEqual(["I-1"]);
  });
});
