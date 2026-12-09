import { describe, expect, it } from "vitest";
import { buildTelegramNotice } from "./telegramMessageNotice";

describe("buildTelegramNotice", () => {
  it("includes the event subject, action and full work address", () => {
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório" }, workUrl: "https://flow.test/projects/p/work/t" });
    expect(message.text).toBe("Flow Dev · #41 Exportar relatório\nAlpha\na review terminou com ressalvas\nRevise as ressalvas no trabalho.\nAbrir o trabalho: https://flow.test/projects/p/work/t");
  });

  it("includes the project and full PR address for EV-11", () => {
    const content = { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", pullRequestUrl: "https://github.com/acme/alpha/pull/41" };
    const message = buildTelegramNotice({ code: "EV-11", content, workUrl: "https://flow.test/work" });
    expect(message.text).toContain("\nAlpha\n");
    expect(message.text).toContain("Pull request: https://github.com/acme/alpha/pull/41");
    expect(buildTelegramNotice({ code: "EV-05", content, workUrl: "https://flow.test/work" }).text).not.toContain(content.pullRequestUrl);
  });

  it("shows permission titles and the Flow Dev decision instruction", () => {
    const message = buildTelegramNotice({ code: "EV-02", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", detail: { kind: "permission", requestId: "r1", title: "Rodar pnpm install" } }, workUrl: "https://flow.test/work" });
    expect(message.text).toContain("Rodar pnpm install\nDecida no Flow Dev");
    expect(message).not.toHaveProperty("buttons");
  });

  it("V-07g includes registered agent text in a review notice", () => {
    const detail = `${"R".repeat(3000)}… continua no Flow Dev`;
    const message = buildTelegramNotice({ code: "EV-05", content: { projectName: "Alpha", issueNumber: 41, issueTitle: "Exportar relatório", detail: { kind: "text", text: detail } }, workUrl: "https://flow.test/projects/p/work/t" });
    expect(message.text).toContain("a review terminou com ressalvas");
    expect(message.text).toContain(detail);
    expect(message.text).toContain("Abrir o trabalho: https://flow.test/projects/p/work/t");
  });
});
