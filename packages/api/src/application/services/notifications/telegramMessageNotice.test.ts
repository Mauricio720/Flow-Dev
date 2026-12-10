import { describe, expect, it } from "vitest";
import { buildTelegramNotice } from "./telegramMessageNotice";
import { telegramVisibleLength } from "./agentTextTelegram";

const NESTED_FINDINGS_REPORT = "---\ntitle: \"Revisão 001\"\nverdict: REPROVADO\n---\n# Revisão 001\n\n## Achados\n\n- **Onde:**\n  - `a.ts:1`\n  - `b.ts:2`\n- **Contra:** REQ-018";

describe("buildTelegramNotice", () => {
  it("builds the notice for a report with a nested findings list", () => {
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 43, issueTitle: "Alertas", detail: { kind: "text", text: NESTED_FINDINGS_REPORT } }, workUrl: "https://flow.test/work" });
    expect(message.text.html).toContain("Veredito: <b>REPROVADO</b>");
    expect(message.text.html).toContain("• <b>Onde:</b>\n  • <code>a.ts:1</code>\n  • <code>b.ts:2</code>\n• <b>Contra:</b> REQ-018");
    expect(message.text.plain).toContain("• Onde:\n  • a.ts:1\n  • b.ts:2\n• Contra: REQ-018");
    expect(`${message.text.html}${message.text.plain}`).not.toContain("**");
  });

  it("includes the event subject, action and full work address", () => {
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório" }, workUrl: "https://flow.test/projects/p/work/t" });
    expect(message.text.plain).toBe("Flow Dev · #41 Exportar relatório\nAlpha\na review terminou com ressalvas\nRevise as ressalvas no trabalho.\nAbrir o trabalho: https://flow.test/projects/p/work/t");
  });

  it("includes the project and full PR address for EV-11", () => {
    const content = { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", pullRequestUrl: "https://github.com/acme/alpha/pull/41" };
    const message = buildTelegramNotice({ code: "EV-11", content, workUrl: "https://flow.test/work" });
    expect(message.text.plain).toContain("\nAlpha\n");
    expect(message.text.plain).toContain("Pull request: https://github.com/acme/alpha/pull/41");
    expect(buildTelegramNotice({ code: "EV-05", content, workUrl: "https://flow.test/work" }).text.plain).not.toContain(content.pullRequestUrl);
  });

  it("shows permission titles and the Flow Dev decision instruction", () => {
    const message = buildTelegramNotice({ code: "EV-02", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", detail: { kind: "permission", requestId: "r1", title: "Rodar pnpm install" } }, workUrl: "https://flow.test/work" });
    expect(message.text.plain).toContain("Rodar pnpm install\nDecida no Flow Dev");
    expect(message).not.toHaveProperty("buttons");
  });

  it("V-07g includes registered agent text in a review notice", () => {
    const detail = `${"R".repeat(3000)}… continua no Flow Dev`;
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", detail: { kind: "text", text: detail } }, workUrl: "https://flow.test/projects/p/work/t" });
    expect(message.text.plain).toContain("a review terminou com ressalvas");
    expect(message.text.plain).toContain(detail);
    expect(message.text.plain).toContain("Abrir o trabalho: https://flow.test/projects/p/work/t");
  });

  it("V-01h formats the review title, verdict and report in the required order", () => {
    const text = `---\ntitle: "Revisão de conformidade 002: Aba Teste manual (Issue #41)"\ntype: chore\ncomplexity: low\nverdict: APROVADO COM RESSALVAS\nlotes: 1\n---\n# Revisão de conformidade 002\n\n> Resultado com ressalvas.\n\nCommit: \`HEAD\``;
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Flow Core", issueNumber: 41, issueTitle: "Adicionar aba de teste manual", detail: { kind: "text", text } }, workUrl: "https://flow.test/projects/p/work/t" });
    const html = message.text.html;
    expect(html).toContain("<b>Flow Dev · #41 Adicionar aba de teste manual</b>");
    expect(html).toContain("<b>a review terminou com ressalvas</b>");
    expect(html).toContain("Veredito: <b>APROVADO COM RESSALVAS</b>");
    expect(html).toContain("<b>Revisão de conformidade 002</b>");
    expect(html).toContain("<blockquote>Resultado com ressalvas.</blockquote>");
    expect(html).toContain("<code>HEAD</code>");
    expect(html.indexOf("Veredito:")).toBeLessThan(html.indexOf("<b>Revisão de conformidade 002</b>"));
    expect(html).toContain("Abrir o trabalho: https://flow.test/projects/p/work/t");
    expect(html).not.toMatch(/^(title|type|complexity|lotes):/m);
    expect(html).not.toContain("**");
    expect(message.text.plain).toContain("Veredito: APROVADO COM RESSALVAS");
    expect(message.text.plain.indexOf("Veredito:")).toBeLessThan(message.text.plain.indexOf("Revisão de conformidade 002"));
  });

  it("V-01i keeps Telegram output within its visible limit and closes tags after truncation", () => {
    const report = `${"Parágrafo longo para o relatório.\n\n".repeat(160)}Fim do relatório.`;
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Relatório", detail: { kind: "text", text: report } }, workUrl: "https://flow.test/work" });
    const html = message.text.html;
    expect(telegramVisibleLength(html)).toBeLessThanOrEqual(4096);
    expect(message.text.plain).toContain("… continua no Flow Dev");
    expect(html.indexOf("… continua no Flow Dev")).toBeLessThan(html.indexOf("Abrir o trabalho:"));
    expect(html.match(/<b>/g)?.length).toBe(html.match(/<\/b>/g)?.length);
    expect(html.match(/<p>/g)?.length ?? 0).toBe(html.match(/<\/p>/g)?.length ?? 0);
  });
});
