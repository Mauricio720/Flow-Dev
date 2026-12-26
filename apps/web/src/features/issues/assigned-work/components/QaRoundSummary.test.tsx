import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { openedMode } from "@/test/documentReading";
import { QA_IMAGE_ID, qaContentOf, qaRoundOf } from "@/test/qa";
import { P, T } from "@/test/tasks";
import type { QaContentView } from "../qaContract";
import { QaReport } from "./QaReport";

const PATH = "docs/qa/reports/2026-11-29-login-rodada-1.md";
const bugOf = (id: string, impact: string) => ({ id, title: id, impact, status: "open", available: true });
const rejectedContent = (): QaContentView => ({
  ...qaContentOf("# Relatório completo\n\n![Tela antiga](../evidence/login.png)", [{ sourcePath: "docs/qa/evidence/login.png", imageId: QA_IMAGE_ID, failure: null }]),
  summary: { overview: "O login foi testado e o rodapé falhou.", operatorActions: "Conferir o e-mail recebido." },
  bugs: [bugOf("BUG-20261129-rodape", "Blocks-Completion"), bugOf("BUG-20261129-botao", "Friction")],
});

async function mountReport(content: QaContentView) {
  render(<QaReport scope={{ projectId: P, taskId: T }} round={qaRoundOf(1)} report={{ content, failed: false }} />);
  await openedMode();
  return screen.getByRole("article", { name: "Relatório" });
}

const detailsOf = (article: HTMLElement) => article.querySelector("details")!;
const follows = (first: Node, second: Node) => Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);

describe("QA round summary", () => {
  it("V-09a opens with verdict, bug counts and sections, keeping the full report collapsed", async () => {
    const article = await mountReport(rejectedContent());
    const ordered = ["Reprovada", "2 bugs nesta rodada · 2 abertos", "Impede concluir 1 · Atrito 1", "Resumo", "O login foi testado e o rodapé falhou.", "O que depende de você", "Conferir o e-mail recebido.", "Ver relatório completo"].map((text) => within(article).getByText(text));
    expect(ordered.slice(1).every((node, index) => follows(ordered[index]!, node))).toBe(true);
    expect(article.firstElementChild?.firstElementChild).toBe(ordered[0]);
    expect(detailsOf(article).open).toBe(false);
    expect(within(article).queryByRole("heading", { name: PATH })).toBeNull();
  });

  it("V-09b shows the report with its images and the path as a detail after opening it", async () => {
    const article = await mountReport(rejectedContent());
    await userEvent.click(within(article).getByText("Ver relatório completo"));
    const details = detailsOf(article);
    expect(details.open).toBe(true);
    expect(within(details).getByRole("heading", { name: "Relatório completo" })).toBeTruthy();
    expect(within(details).getByRole("img", { name: "Tela antiga" }).getAttribute("src")).toBe(`/api/qa-images/${QA_IMAGE_ID}`);
    expect(within(details).getByText(PATH).tagName).toBe("P");
  });

  it("V-09c shows an old round without sections and without bugs", async () => {
    const article = await mountReport(qaContentOf("# Relatório antigo"));
    expect(within(article).getByText("Reprovada")).toBeTruthy();
    expect(within(article).getByText("Nenhum bug nesta rodada.")).toBeTruthy();
    expect(within(article).queryByText("Resumo")).toBeNull();
    expect(within(article).queryByText("O que depende de você")).toBeNull();
    expect(within(article).queryByRole("alert")).toBeNull();
  });

  it("omits only the missing section", async () => {
    const article = await mountReport({ ...qaContentOf("# Relatório"), summary: { overview: null, operatorActions: "Nada." } });
    expect(within(article).getByRole("region", { name: "O que depende de você" }).textContent).toContain("Nada.");
    expect(within(article).queryByRole("region", { name: "Resumo" })).toBeNull();
  });

  it("V-09d shows only the verdict and the current notice for a report that is too large", async () => {
    const article = await mountReport({ ...qaContentOf(""), report: { unavailable: "too_large", path: PATH } });
    expect(within(article).getByText("Reprovada")).toBeTruthy();
    expect(within(article).getByRole("status").textContent).toBe(`O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em ${PATH}.`);
    expect(within(article).queryByText(/bug/i)).toBeNull();
    expect(within(article).queryByText("Ver relatório completo")).toBeNull();
    expect(detailsOf(article)).toBeNull();
  });
});
