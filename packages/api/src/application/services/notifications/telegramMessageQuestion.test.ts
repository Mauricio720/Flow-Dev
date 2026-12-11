import { describe, expect, it } from "vitest";
import type { Question } from "../../terminal/sessionInteraction";
import { buildTelegramQuestion } from "./telegramMessageQuestion";

const work = { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", workUrl: "https://flow.test/projects/p/work/t" };
const question: Question = { question: "Qual formato?", header: "Formato", multiSelect: false, allowOther: true, options: [{ label: "CSV", description: "Valores separados por vírgula", preview: "id,nome\n1,Ana" }, { label: "XLSX", description: "Planilha do Excel" }] };

describe("buildTelegramQuestion", () => {
  it("V-07a builds the question text, descriptions, work address and option buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question, draft: { labels: [] }, work });
    expect(result.text.plain).toBe("Flow Dev · #41 Exportar relatório\nAlpha\nFormato\nQual formato?\n• CSV — Valores separados por vírgula\nid,nome\n1,Ana\n• XLSX — Planilha do Excel\nAbrir o trabalho: https://flow.test/projects/p/work/t");
    expect(result.text.html).toContain("<b>Flow Dev · #41 Exportar relatório</b>");
    expect(result.text.html).toContain("<b>Formato</b>");
    expect(result.text.html).toContain("• <b>CSV</b> — Valores separados por vírgula");
    expect(result.text.html).toContain("<pre>id,nome\n1,Ana</pre>");
    expect(result.buttons).toEqual([[{ label: "CSV", data: "a:request:0" }], [{ label: "XLSX", data: "a:request:1" }], [{ label: "Outra resposta", data: "o:request" }]]);
  });

  it("V-07b marks selected multiple-choice buttons and adds confirmation", () => {
    const multiple = { ...question, multiSelect: true };
    const result = buildTelegramQuestion({ messageRowId: "request", question: multiple, draft: { labels: ["CSV"] }, work });
    expect(result.buttons.map((row) => row[0]!.label)).toEqual(["✓ CSV", "XLSX", "Confirmar", "Outra resposta"]);
    expect(result.buttons[2]).toEqual([{ label: "Confirmar", data: "c:request" }]);
  });

  it("V-07c omits free text when it is disabled", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, allowOther: false }, draft: { labels: [] }, work });
    expect(result.buttons.map((row) => row[0]!.label)).toEqual(["CSV", "XLSX"]);
  });

  it("V-07d sends secret questions without buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, secret: true }, draft: { labels: [] }, work });
    expect(result.text.html).toContain("<i>Pergunta sigilosa: responda no Flow Dev</i>");
    expect(result.text.plain).not.toContain("Qual formato?");
    expect(result.text.html).not.toContain("CSV");
    expect(result.buttons).toEqual([]);
  });

  it("omits buttons on a normal question when another question is secret", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question, requestHasSecret: true, draft: { labels: [] }, work });
    expect(result.text.plain).not.toContain("Qual formato?");
    expect(result.text.html).toContain("Pergunta sigilosa: responda no Flow Dev");
    expect(result.buttons).toEqual([]);
  });

  it("V-07e truncates long previews with the Telegram limit notice and no buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, options: [{ label: "CSV", description: "d", preview: "x".repeat(5000) }] }, draft: { labels: [] }, work });
    expect(result.text.plain).toHaveLength(4096);
    expect(result.text.html).toContain("<i>Pergunta longa demais para o Telegram: responda no Flow Dev</i>");
    expect(result.buttons).toEqual([]);
  });

  it("V-02c keeps the long-question notice italic and omits option buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, question: "x".repeat(5000) }, draft: { labels: [] }, work });
    expect(result.text.plain).toHaveLength(4096);
    expect(result.text.html).toContain("<i>Pergunta longa demais para o Telegram: responda no Flow Dev</i>");
    expect(result.buttons).toEqual([]);
  });

  it("escapes option labels and previews before including them in HTML", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, options: [{ label: "<CSV>", description: "CSV & dados", preview: "<valor>" }] }, draft: { labels: [] }, work });
    expect(result.text.html).toContain("<b>&lt;CSV&gt;</b> — CSV &amp; dados");
    expect(result.text.html).toContain("<pre>&lt;valor&gt;</pre>");
  });
});
