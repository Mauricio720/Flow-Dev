import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EXPERIENCE_TEXT, openedRefs, readyView, serveDocument } from "@/test/documentReading";
import { QA_IMAGE_ID, qaBugOf, qaContentOf, qaCycleOf, qaPlanOf, qaRoundOf } from "@/test/qa";
import { mountQa, serveQa } from "@/test/qaStage";
import { T } from "@/test/tasks";
import { taskApi } from "@/test/taskApi";

vi.mock("mermaid", () => ({ default: { initialize: vi.fn(), render: vi.fn().mockResolvedValue({ svg: "<svg xmlns='http://www.w3.org/2000/svg'><text>ok</text></svg>" }) } }));

const qaApi = taskApi.qa;
const planning = { stepRole: "qa" as const };
const LONG_TEXT = Array.from({ length: 60 }, (_unused, index) => `Passo ${index + 1} do roteiro completo.`).join("\n\n");
const document = (path: string, group: "journeys" | "charters" | "scenarios" | "other", markdown: string) => ({ path, group, markdown });

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.session.timeline.query.mockReset().mockResolvedValue({ events: [], nextCursor: null } as never);
});

describe("QA plan", () => {
  it("V-09l shows every document in full under Jornadas, Roteiros, Cenários and Outros", async () => {
    serveQa(qaCycleOf(planning));
    qaApi.plan.query.mockResolvedValue(qaPlanOf([
      document("docs/qa/journeys/login.md", "journeys", LONG_TEXT),
      document("docs/qa/charters/api.md", "charters", "# Roteiro da API"),
      document("docs/qa/scenarios/erro.md", "scenarios", "Cenário de erro"),
      document("docs/qa/README.md", "other", "Notas gerais"),
    ]));
    mountQa();
    const plan = await screen.findByRole("region", { name: "Plano" });
    expect(await within(plan).findByRole("region", { name: "Jornadas" })).toBeTruthy();
    for (const group of ["Roteiros", "Cenários", "Outros"]) expect(within(plan).getByRole("region", { name: group })).toBeTruthy();
    expect(within(plan).getByText("Passo 1 do roteiro completo.")).toBeTruthy();
    expect(within(plan).getByText("Passo 60 do roteiro completo.")).toBeTruthy();
    expect(within(plan).getByText("Roteiro da API")).toBeTruthy();
    expect(within(plan).getByText("Notas gerais")).toBeTruthy();
    expect(within(plan).getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent)).toEqual(["Jornadas", "Roteiros", "Cenários", "Outros"]);
  });

  it("V-09l draws the flowchart of a plan document in place with the document name", async () => {
    serveQa(qaCycleOf(planning));
    qaApi.plan.query.mockResolvedValue(qaPlanOf([document("docs/qa/journeys/login.md", "journeys", "Antes\n\n```mermaid\nflowchart TD\n A --> B\n```\n\nDepois")]));
    mountQa();
    expect(await screen.findByRole("img", { name: "Fluxograma de login.md" })).toBeTruthy();
    expect(screen.getByText("Depois")).toBeTruthy();
  });

  it("V-09m says the cycle reused the plan when no document was written", async () => {
    serveQa(qaCycleOf(planning));
    mountQa();
    expect(await screen.findByText("Este ciclo reaproveitou o plano existente: nenhum documento de plano foi gravado.")).toBeTruthy();
  });

  it("does not show the plan section while the plan is still being written", async () => {
    serveQa(qaCycleOf({ stepRole: "qa_plan" }));
    mountQa();
    await screen.findByRole("region", { name: "QA da feature" });
    expect(screen.queryByRole("region", { name: "Plano" })).toBeNull();
    expect(qaApi.plan.query).not.toHaveBeenCalled();
  });
});

describe("QA report", () => {
  const rounds = [qaRoundOf(1), qaRoundOf(2, { verdict: null, reportPath: null, reportVersionId: null, at: null })];

  it("V-10h lists rounds latest first with number, verdict and date, opening the latest report that exists", async () => {
    serveQa(qaCycleOf({ ...planning, round: 2, rounds: [qaRoundOf(1), qaRoundOf(2, { verdict: "approved" }), qaRoundOf(3, { verdict: null, reportPath: null, reportVersionId: null, at: null })] }));
    mountQa();
    const list = await screen.findByRole("list", { name: "Rodadas" });
    const items = within(list).getAllByRole("listitem").map((item) => item.textContent ?? "");
    expect(items[0]).toContain("Rodada 3");
    expect(items[0]).toContain("Em andamento");
    expect(items[1]).toMatch(/Rodada 2.*Aprovada.*29\/11/);
    expect(items[2]).toMatch(/Rodada 1.*Reprovada.*29\/11/);
    expect(await screen.findByText("docs/qa/reports/2026-11-29-login-rodada-2.md")).toBeTruthy();
    expect(within(list).getAllByRole("button").map((button) => button.getAttribute("aria-current"))).toEqual(["true", null]);
  });

  it("V-10h opens the report of the clicked round with the image at the cited spot", async () => {
    serveQa(qaCycleOf({ ...planning, round: 2, rounds: [qaRoundOf(1), qaRoundOf(2)] }));
    qaApi.content.query.mockImplementation(async ({ round }) => round === 1
      ? qaContentOf("Antes\n\n![Tela antiga](../evidence/login.png)\n\nDepois", [{ sourcePath: "docs/qa/evidence/login.png", imageId: QA_IMAGE_ID, failure: null }])
      : qaContentOf("Relatório da segunda rodada"));
    mountQa();
    expect(await screen.findByText("Relatório da segunda rodada")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: /Rodada 1/ }));
    const image = (await screen.findByRole("img", { name: "Tela antiga" })) as HTMLImageElement;
    expect(image.getAttribute("src")).toBe(`/api/qa-images/${QA_IMAGE_ID}`);
    expect(image.getAttribute("loading")).toBe("lazy");
    expect(screen.getByText("Antes").compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(image.compareDocumentPosition(screen.getByText("Depois")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByText("Relatório da segunda rodada")).toBeNull();
    expect(qaApi.content.query).toHaveBeenLastCalledWith(expect.objectContaining({ round: 1 }));
  });

  it("B-02 shows a report without captures in full, with no warning", async () => {
    serveQa(qaCycleOf({ ...planning, rounds: [rounds[0]!] }));
    qaApi.content.query.mockResolvedValue(qaContentOf(LONG_TEXT));
    mountQa();
    expect(await screen.findByText("Passo 60 do roteiro completo.")).toBeTruthy();
    expect(screen.queryByText(/Imagem não disponível/)).toBeNull();
  });

  it("V-09m shows the large-report notice with the path, keeping the round in the list", async () => {
    serveQa(qaCycleOf({ ...planning, rounds: [qaRoundOf(1, { reportVersionId: null })] }));
    qaApi.content.query.mockResolvedValue({ report: { unavailable: "too_large", path: "docs/qa/reports/grande.md" }, images: [], summary: { overview: null, operatorActions: null }, bugs: [] });
    mountQa();
    expect(await screen.findByText("O relatório passou de 1 MB e não pode ser exibido aqui. Ele está em docs/qa/reports/grande.md.")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Rodada 1/ })).toBeTruthy();
  });

  it("V-09m shows the unavailable notice for a missing report without breaking the stage", async () => {
    serveQa(qaCycleOf({ ...planning, rounds: [rounds[0]!] }));
    qaApi.content.query.mockResolvedValue({ report: { unavailable: "missing", path: "docs/qa/reports/sumiu.md" }, images: [], summary: { overview: null, operatorActions: null }, bugs: [] });
    mountQa();
    expect(await screen.findByText("O relatório não está disponível. Ele deveria estar em docs/qa/reports/sumiu.md.")).toBeTruthy();
    expect(screen.getByRole("region", { name: "QA da feature" })).toBeTruthy();
  });

  it("CA-14 opens the experience of the chosen round and keeps the verdict and the bugs in both modes", async () => {
    serveDocument(readyView());
    serveQa(qaCycleOf({ ...planning, round: 2, rounds: [qaRoundOf(1), qaRoundOf(2)] }));
    qaApi.content.query.mockResolvedValue({ ...qaContentOf("Texto do relatório"), bugs: [qaBugOf()] });
    mountQa();
    const article = await screen.findByRole("article", { name: "Relatório" });
    const expectDecisions = () => {
      expect(within(article).getByRole("heading", { name: "Reprovada" })).toBeTruthy();
      expect(within(article).getByText("1 bug nesta rodada · 1 aberto")).toBeTruthy();
    };
    expect(await within(article).findByText(EXPERIENCE_TEXT)).toBeTruthy();
    expectDecisions();
    await userEvent.click(within(article).getByRole("tab", { name: "Texto" }));
    expect(within(article).getByText("Texto do relatório")).toBeTruthy();
    expectDecisions();
    await userEvent.click(screen.getByRole("button", { name: /Rodada 1/ }));
    expect(await screen.findByText(EXPERIENCE_TEXT)).toBeTruthy();
    expect(openedRefs()).toEqual([qaRoundOf(2), qaRoundOf(1)].map((round) => `work-document report:${T}:${round.reportVersionId}`));
  });
});
