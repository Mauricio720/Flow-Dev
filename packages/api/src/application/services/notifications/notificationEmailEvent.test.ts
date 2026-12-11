import { describe, expect, it } from "vitest";
import { buildEventEmail } from "./notificationEmailEvent";

const NESTED_FINDINGS_REPORT = "---\ntitle: \"Revisão 001\"\nverdict: REPROVADO\n---\n# Revisão 001\n\n## Achados\n\n- **Onde:**\n  - `a.ts:1`\n  - `b.ts:2`\n- **Contra:** REQ-018";

describe("buildEventEmail", () => {
  it("builds the e-mail for a report with a nested findings list", () => {
    const email = buildEventEmail({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 43, issueTitle: "Alertas", detail: { kind: "text", text: NESTED_FINDINGS_REPORT } }, links: { work: "https://flow.test/work", settings: "https://flow.test/settings", unsubscribe: "https://flow.test/unsubscribe" } });
    expect(email.html).toContain("<p><strong>Veredito: REPROVADO</strong></p>");
    expect(email.html).toContain("<ul><li><strong>Onde:</strong><ul><li><code>a.ts:1</code></li><li><code>b.ts:2</code></li></ul></li><li><strong>Contra:</strong> REQ-018</li></ul>");
    expect(email.text).toContain("• Onde:\n  • a.ts:1\n  • b.ts:2\n• Contra: REQ-018");
    expect(`${email.html}${email.text}`).not.toContain("**");
  });

  it("includes the work link in HTML and plain text", () => {
    const email = buildEventEmail({ code: "EV-02", content: { projectName: "Relatórios", issueNumber: 41, issueTitle: "Exportar relatório" }, links: { work: "https://flow.test/projects/p/work/t", settings: "https://flow.test/settings/notifications", unsubscribe: "https://flow.test/notifications/unsubscribe?token=x" } });
    expect(email.subject).toBe("Flow Dev · #41 Exportar relatório: o agente fez uma pergunta");
    expect(email.html).toContain('<a href="https://flow.test/projects/p/work/t">Abrir o trabalho</a>');
    expect(email.text).toContain("Abrir o trabalho: https://flow.test/projects/p/work/t");
    expect(email.html).toContain("Desativar estes e-mails");
    expect(email.html).toMatch(/<footer><p>[^<]*<\/p><p><a href="https:\/\/flow\.test\/settings\/notifications">Notificações<\/a><\/p><p><a href="https:\/\/flow\.test\/notifications\/unsubscribe\?token=x">Desativar estes e-mails<\/a><\/p><\/footer>/);
  });
  it("includes the pull request URL only for EV-11 and excludes extra content", () => {
    const common = { projectName: "P", issueNumber: 1, issueTitle: "T", pullRequestUrl: "https://github.com/o/r/pull/88", question: "segredo" };
    const links = { work: "https://flow.test/work", settings: "https://flow.test/settings/notifications", unsubscribe: "https://flow.test/unsubscribe" };
    const pr = buildEventEmail({ code: "EV-11", content: common, links });
    const other = buildEventEmail({ code: "EV-02", content: common, links });
    expect(pr.text).toContain(common.pullRequestUrl);
    expect(`${other.subject}${other.html}${other.text}`).not.toContain(common.pullRequestUrl);
    expect(`${pr.subject}${pr.html}${pr.text}`).not.toContain("segredo");
  });
  it("V-07h escapes agent text in HTML and preserves it in plain text", () => {
    const email = buildEventEmail({ code: "EV-16", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar", detail: { kind: "text", text: "<b>branch protegida</b>" } }, links: { work: "https://flow.test/work", settings: "https://flow.test/settings", unsubscribe: "https://flow.test/unsubscribe" } });
    expect(email.html).toContain("&lt;b&gt;branch protegida&lt;/b&gt;");
    expect(email.text).toContain("<b>branch protegida</b>");
    expect(email.subject).toBe("Flow Dev · #41 Exportar: a publicação foi bloqueada");
  });

  it("V-04a highlights the verdict and renders the report without frontmatter", () => {
    const report = `---\ntitle: "Revisão de conformidade 002"\ntype: chore\ncomplexity: low\nverdict: APROVADO COM RESSALVAS\nlotes: 1\n---\n# Revisão de conformidade 002\n\nTexto do relatório.\n\n- Primeiro item\n- Segundo item\n\n> Citação importante.`;
    const email = buildEventEmail({ code: "EV-05", content: { projectName: "Flow Core", issueNumber: 41, issueTitle: "Adicionar aba", detail: { kind: "text", text: report } }, links: { work: "https://flow.test/work", settings: "https://flow.test/settings", unsubscribe: "https://flow.test/unsubscribe" } });
    expect(email.html).toContain("<p><strong>Veredito: APROVADO COM RESSALVAS</strong></p>");
    expect(email.html).toContain("<h1>Revisão de conformidade 002</h1>");
    expect(email.html).toContain("<p>Texto do relatório.</p>");
    expect(email.html).toContain("<ul>");
    expect(email.html).toContain("<blockquote>");
    expect(email.html).not.toMatch(/^(title|type|complexity|lotes):/m);
    expect(email.text).toContain("Veredito: APROVADO COM RESSALVAS");
    expect(email.text).not.toMatch(/^(title|type|complexity|lotes):/m);
    expect(email.html).toContain('<a href="https://flow.test/work">Abrir o trabalho</a>');
    expect(email.html).toContain('<a href="https://flow.test/settings">Notificações</a>');
    expect(email.html).toContain('<a href="https://flow.test/unsubscribe">Desativar estes e-mails</a>');
    expect(email.text).toContain("Abrir o trabalho: https://flow.test/work");
    expect(email.text).toContain("Notificações: https://flow.test/settings");
    expect(email.text).toContain("Desativar estes e-mails: https://flow.test/unsubscribe");
  });

  it("V-04b escapes HTML and omits unsafe report link destinations", () => {
    const email = buildEventEmail({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Review", detail: { kind: "text", text: "<script>alert(1)</script>\n\n[x](javascript:alert(1))" } }, links: { work: "https://flow.test/work", settings: "https://flow.test/settings", unsubscribe: "https://flow.test/unsubscribe" } });
    expect(email.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(email.html).not.toContain("href=\"javascript:");
  });
});
