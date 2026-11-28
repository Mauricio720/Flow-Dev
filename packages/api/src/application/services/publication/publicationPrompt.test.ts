import { describe, expect, it } from "vitest";
import { publicationPrompt, publicationReportPath } from "./publicationPrompt";

const publication = { issue: { number: 42, title: "Adicionar modo de publicação", body: "Conteúdo da Issue" }, folder: "/work/app", branch: "flow/issue-42", baseBranch: "development", reference: "closes" as const, reportPath: ".flow-spec/publicacao/abc.md" };

describe("publication prompt", () => {
  it("includes the issue, folder, branch, base, reference, and report path", () => {
    const prompt = publicationPrompt(publication);
    expect(prompt.startsWith("/flow-dev:flow-pull-request Publique o trabalho da Issue #42.")).toBe(true);
    expect(prompt).toContain("Issue #42 — Adicionar modo de publicação");
    expect(prompt).toContain("Pasta: /work/app");
    expect(prompt).toContain("Branch: flow/issue-42");
    expect(prompt).toContain("Base do PR: development");
    expect(prompt).toContain("Referência: Closes #42");
    expect(prompt).toContain("Relatório: .flow-spec/publicacao/abc.md");
    expect(prompt).not.toContain("A revisão foi parcial");
  });

  it("keeps partial review references open", () => {
    const prompt = publicationPrompt({ ...publication, reference: "refs" });
    expect(prompt).toContain("Referência: Refs #42");
    expect(prompt).toContain("A revisão foi parcial");
  });

  it("builds the unique report path from the publication ID", () => {
    expect(publicationReportPath("abc-123")).toBe(".flow-spec/publicacao/abc-123.md");
  });

  it("uses the route prompt's body truncation helper within the shared size limit", () => {
    const prompt = publicationPrompt({ ...publication, issue: { ...publication.issue, body: "x".repeat(50_000) } });
    expect(prompt.length).toBeLessThanOrEqual(20_000);
    expect(prompt).toContain("[corpo cortado — leia a Issue completa no link]");
  });
});
