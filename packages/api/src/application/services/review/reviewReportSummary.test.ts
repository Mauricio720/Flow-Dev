import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EMPTY_REVIEW_SUMMARY, reviewReportSummary } from "./reviewReportSummary";

const fixture = (name: string) => readFileSync(new URL(`./__fixtures__/${name}`, import.meta.url), "utf8");
const publicReport = fixture("publicacao-review-001.md");
const legacyReport = fixture("legacy-review-001.md");

describe("reviewReportSummary", () => {
  it("CA-02 reads the verdict reason without the severity table", () => {
    const { reason } = reviewReportSummary(publicReport);
    expect(reason).toMatch(/^Sem worktree, o Flow Dev cria `flow\/issue-<N>`/);
    expect(reason).toMatch(/grava o motivo escrito no relatório\.$/);
    expect(reason).not.toContain("|");
  });

  it("CA-04 reads O que depende de você at any level and without accents", () => {
    const summary = reviewReportSummary("## Veredito: APROVADO\n\nOk.\n\n### o que depende de voce\n- **Decisão:** escolher A.\n\n## Atualizações de spec a discutir\n- antiga\n");
    expect(summary.pending).toEqual({ kind: "operator", markdown: "- **Decisão:** escolher A." });
  });

  it("CA-04 falls back to Atualizações de spec a discutir in older reports", () => {
    const { pending } = reviewReportSummary(publicReport);
    expect(pending?.kind).toBe("spec");
    expect(pending?.markdown).toMatch(/^- \*\*Aba escondida × US-01 cen\. 4/);
  });

  it("CA-07 keeps only what an older or free-form report has", () => {
    const legacy = reviewReportSummary(legacyReport);
    expect(legacy.reason).toMatch(/^O `tasks\.review\.get` só devolve ciclo não final/);
    expect(legacy.findings.map((finding) => finding.id)).toEqual(["B-1", "B-2", "I-1", "I-2", "M-1", "M-2", "M-3"]);
    expect(reviewReportSummary("# Relatório aprovado\n\nOs critérios aprovados foram atendidos.\n")).toEqual(EMPTY_REVIEW_SUMMARY);
    expect(reviewReportSummary("# Revisão\n\n**Veredito:** REPROVADO\n")).toEqual(EMPTY_REVIEW_SUMMARY);
  });

  it("CA-02 returns no findings for an approved report without them", () => {
    expect(reviewReportSummary("## Veredito: APROVADO\n\nTudo certo.\n\n| Bloqueante | Importante | Menor |\n|---|---|---|\n| 0 | 0 | 0 |\n\n## Achados\n\nNenhum.\n")).toEqual({ reason: "Tudo certo.", findings: [], pending: null });
  });
});
