import { describe, expect, it } from "vitest";
import type { Question } from "../../terminal/sessionInteraction";
import { buildTelegramQuestion } from "./telegramMessageQuestion";

const work = { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", workUrl: "https://flow.test/projects/p/work/t" };
const question: Question = { question: "Qual formato?", header: "Formato", multiSelect: false, allowOther: true, options: [{ label: "CSV", description: "Valores separados por vírgula" }, { label: "XLSX", description: "Planilha do Excel" }] };

describe("buildTelegramQuestion", () => {
  it("V-07a builds the question text, descriptions, work address and option buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question, draft: { labels: [] }, work });
    expect(result.text).toBe("Flow Dev · #41 Exportar relatório\nAlpha\nFormato\nQual formato?\nCSV — Valores separados por vírgula\nXLSX — Planilha do Excel\nAbrir o trabalho: https://flow.test/projects/p/work/t");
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
    expect(result.text).toContain("Qual formato?");
    expect(result.text.endsWith("Pergunta sigilosa: responda no Flow Dev")).toBe(true);
    expect(result.buttons).toEqual([]);
  });

  it("omits buttons on a normal question when another question is secret", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question, requestHasSecret: true, draft: { labels: [] }, work });
    expect(result.text).toContain("Qual formato?");
    expect(result.text.endsWith("Pergunta sigilosa: responda no Flow Dev")).toBe(true);
    expect(result.buttons).toEqual([]);
  });

  it("V-07e truncates long previews with the Telegram limit notice and no buttons", () => {
    const result = buildTelegramQuestion({ messageRowId: "request", question: { ...question, options: [{ label: "CSV", description: "d", preview: "x".repeat(5000) }] }, draft: { labels: [] }, work });
    expect(result.text).toHaveLength(4096);
    expect(result.text.endsWith("Pergunta longa demais para o Telegram: responda no Flow Dev")).toBe(true);
    expect(result.buttons).toEqual([]);
  });
});
