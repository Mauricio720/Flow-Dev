import { describe, expect, it } from "vitest";
import { readExecutionReviewReport } from "./executionReviewReport";

const TABLE_HEADER = "| Critério | Situação | Evidência ou motivo |\n|---|---|---|";
const report = (verdict: string, rows: string[]) => `# Revisão da execução\n\nveredito: ${verdict}\n\n${TABLE_HEADER}\n${rows.join("\n")}\n`;

describe("execution review report", () => {
  it("V-02e reads the counts and the reason of the blocked criterion", () => {
    const markdown = report("bloqueada", ["| CA-01 | cumprido | src/login.ts:12 |", "| CA-02 | cumprido | test/login.test.ts |", "| CA-03 | pendente | falta o teste de erro |", "| CA-04 | bloqueado | o ambiente não tem a variável SMTP_HOST |"]);
    expect(readExecutionReviewReport(markdown)).toEqual({ counts: { fulfilled: 2, pending: 1, blocked: 1 }, verdict: "blocked", blockedReasons: [{ id: "CA-04", reason: "o ambiente não tem a variável SMTP_HOST" }] });
  });

  it("V-01d recomputes the verdict when the declared line says approved but a row is pending", () => {
    const markdown = report("aprovada", ["| CA-01 | cumprido | a |", "| CA-02 | pendente | falta o teste |"]);
    expect(readExecutionReviewReport(markdown)).toMatchObject({ verdict: "pending", counts: { fulfilled: 1, pending: 1, blocked: 0 } });
  });

  it("V-02e approves only when every criterion is fulfilled", () => {
    const markdown = report("aprovada", ["| CA-01 | cumprido | a |", "| CA-02 | cumprido | b |", "| CA-03 | cumprido | c |", "| CA-04 | cumprido | d |"]);
    expect(readExecutionReviewReport(markdown)).toEqual({ counts: { fulfilled: 4, pending: 0, blocked: 0 }, verdict: "approved", blockedReasons: [] });
  });

  it("V-02e refuses a report without criterion rows or without the verdict line", () => {
    expect(readExecutionReviewReport(report("aprovada", []))).toEqual({ refusal: "unreadable_verdict" });
    expect(readExecutionReviewReport(`# Revisão\n\n${TABLE_HEADER}\n| CA-01 | cumprido | a |\n`)).toEqual({ refusal: "unreadable_verdict" });
    expect(readExecutionReviewReport(report("talvez", ["| CA-01 | cumprido | a |"]))).toEqual({ refusal: "unreadable_verdict" });
  });
});
