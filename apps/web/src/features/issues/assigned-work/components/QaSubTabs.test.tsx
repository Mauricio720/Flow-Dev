import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { qaContentOf, qaCycleOf, qaPlanOf, qaRoundOf } from "@/test/qa";
import { mountQa, serveQa } from "@/test/qaStage";
import { taskApi } from "@/test/taskApi";
import { timelineOf } from "@/test/session";

const qaApi = taskApi.qa;

beforeEach(() => {
  qaApi.get.query.mockReset();
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório da rodada"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("QA sub-tabs", () => {
  it("V-04e opens on Rodadas with the report of the default round when a round has report and verdict", async () => {
    serveQa(qaCycleOf({ state: "approved", round: 2, rounds: [qaRoundOf(1), qaRoundOf(2, { verdict: "approved" })] }));
    mountQa();
    expect((await screen.findByRole("tab", { name: "Rodadas" })).getAttribute("aria-selected")).toBe("true");
    expect(await within(await screen.findByRole("article", { name: "Relatório" })).findByText("docs/qa/reports/2026-11-29-login-rodada-2.md")).toBeTruthy();
  });

  it("V-04e opens on Plano de QA when no round has a report yet", async () => {
    serveQa(qaCycleOf({ rounds: [qaRoundOf(1, { reportPath: null, verdict: null })] }));
    mountQa();
    expect((await screen.findByRole("tab", { name: "Plano de QA" })).getAttribute("aria-selected")).toBe("true");
  });

  it("V-07i says there is no round yet and shows the plan loading, each in its own sub-tab", async () => {
    serveQa(qaCycleOf({ stepRole: "qa" }));
    qaApi.plan.query.mockReturnValue(new Promise(() => undefined));
    mountQa();
    expect(await screen.findByText("Carregando o plano…")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Rodadas" }));
    expect(screen.getByText("Nenhuma rodada ainda.")).toBeTruthy();
    expect(screen.queryByRole("article", { name: "Relatório" })).toBeNull();
  });

  it("V-08e keeps the plan and the reused plan notice in Plano de QA and the list with the report in Rodadas", async () => {
    serveQa(qaCycleOf({ state: "caveats", stepRole: "qa", round: 2, rounds: [qaRoundOf(1), qaRoundOf(2, { verdict: "caveats" })] }));
    mountQa();
    await userEvent.click(await screen.findByRole("tab", { name: "Plano de QA" }));
    expect(await screen.findByText("Este ciclo reaproveitou o plano existente: nenhum documento de plano foi gravado.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Rodadas" })).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: "Rodadas" }));
    expect(within(screen.getByRole("list", { name: "Rodadas" })).getAllByRole("listitem")).toHaveLength(2);
    expect(await screen.findByText("Relatório da rodada")).toBeTruthy();
    expect(screen.queryByText("Este ciclo reaproveitou o plano existente: nenhum documento de plano foi gravado.")).toBeNull();
  });
});
