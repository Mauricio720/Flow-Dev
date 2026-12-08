import { describe, expect, it } from "vitest";
import { buildEventEmail } from "./notificationEmailEvent";

describe("buildEventEmail", () => {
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
});
