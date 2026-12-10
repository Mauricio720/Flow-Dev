import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { qaBugOf, qaContentOf, qaCycleOf, qaPlanOf, qaRoundOf } from "@/test/qa";
import { mountQa, openQaSubTab, serveQa } from "@/test/qaStage";
import { taskApi } from "@/test/taskApi";
import { timelineOf } from "@/test/session";

const qaApi = taskApi.qa;
const reviewed = { state: "caveats" as const, stepRole: "qa" as const, round: 2, rounds: [qaRoundOf(1), qaRoundOf(2)] };

async function openBugs() {
  mountQa();
  await openQaSubTab("Bugs");
  return screen.getByRole("region", { name: "QA da feature" });
}

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  qaApi.bugs.query.mockReset().mockResolvedValue({ bugs: [] });
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("QA bug list", () => {
  it("V-10a adds Bugs after Plano de QA and Rodadas, keeping Plano de QA as the default without a ready round", async () => {
    serveQa(qaCycleOf());
    mountQa();
    expect((await screen.findByRole("tab", { name: "Plano de QA" })).getAttribute("aria-selected")).toBe("true");
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent).filter((name) => ["Plano de QA", "Rodadas", "Bugs"].includes(name!))).toEqual(["Plano de QA", "Rodadas", "Bugs"]);
    expect(qaApi.bugs.query).not.toHaveBeenCalled();
  });

  it("has no Bugs sub-tab without a cycle", async () => {
    serveQa(null);
    mountQa();
    expect(await screen.findByRole("tab", { name: "Rodadas" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Bugs" })).toBeNull();
  });

  it("V-10b says there is no bug yet while no round has a verdict", async () => {
    serveQa(qaCycleOf({ rounds: [qaRoundOf(1, { verdict: null })] }));
    expect(within(await openBugs()).getByText("Nenhum bug ainda.")).toBeTruthy();
    expect(qaApi.bugs.query).not.toHaveBeenCalled();
  });

  it("V-10c says the cycle found no bug, reading once even after switching sub-tabs", async () => {
    serveQa(qaCycleOf(reviewed));
    expect(await within(await openBugs()).findByText("Nenhum bug encontrado neste ciclo.")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Rodadas" }));
    await userEvent.click(screen.getByRole("tab", { name: "Bugs" }));
    expect(screen.getByText("Nenhum bug encontrado neste ciclo.")).toBeTruthy();
    expect(qaApi.bugs.query).toHaveBeenCalledTimes(1);
  });

  it("V-10d says the bugs are loading", async () => {
    serveQa(qaCycleOf(reviewed));
    qaApi.bugs.query.mockReturnValue(new Promise(() => undefined));
    expect(within(await openBugs()).getByRole("status").textContent).toBe("Carregando os bugs…");
  });

  it("V-10d shows the unavailable content message when the read fails", async () => {
    serveQa(qaCycleOf(reviewed));
    qaApi.bugs.query.mockRejectedValue(new Error("offline"));
    expect((await within(await openBugs()).findByRole("alert")).textContent).toBe("Não foi possível carregar este conteúdo agora.");
  });

  it("V-10e shows each card with its data and the unavailable card with the id", async () => {
    serveQa(qaCycleOf(reviewed));
    qaApi.bugs.query.mockResolvedValue({ bugs: [
      qaBugOf({ title: "Rodapé cobre o botão", status: "verified", impact: "Friction", persona: "Cliente no celular", journeyStep: "Pagamento", foundInRound: 1, lastRound: 2 }),
      qaBugOf({ id: "BUG-20261129-sem-documento", title: "BUG-20261129-sem-documento", available: false, status: null, impact: null, persona: null, journeyStep: null, details: null }),
    ] });
    const list = await within(await openBugs()).findByRole("list", { name: "Bugs" });
    const [first, second] = within(list).getAllByRole("listitem");
    for (const text of ["Rodapé cobre o botão", "Verificado", "Atrito", "Persona: Cliente no celular", "Passo da jornada: Pagamento", "Achado na rodada 1 · atualizado na rodada 2"]) expect(within(first!).getByText((_content, node) => node?.textContent === text)).toBeTruthy();
    expect(within(second!).getByText("BUG-20261129-sem-documento")).toBeTruthy();
    expect(within(second!).getByText("Detalhes indisponíveis: o documento deste bug não foi capturado.")).toBeTruthy();
    expect(second!.querySelector("details")).toBeNull();
  });
});
