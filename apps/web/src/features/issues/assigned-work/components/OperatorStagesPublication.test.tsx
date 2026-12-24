import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { allTabNames, mountStages, reviewGet, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { openedOf, publicationOf, stageOf, worktreeOf } from "@/test/publication";
import { cycleOf, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import { setOf, taskOf, viewOf } from "@/test/taskSet";

const publicationGet = taskApi.publication.get.query;
const REVIEWED_TABS = ["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoConcluída", "QAPendente"];
const closedStage = () => stageOf({ available: false, blockReason: "work_closed", latest: openedOf(), worktree: worktreeOf({ removable: false, removedAt: "2026-11-28T11:00:00.000Z", removedBy: "Ana" }) });

function reviewedRoute() {
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
  reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" })));
}

async function openTab(name: RegExp) {
  await userEvent.click(within(screen.getByRole("tablist", { name: "Etapas do trabalho" })).getByRole("tab", { name }));
}

describe("OperatorStages publication tab", () => {
  beforeEach(() => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
  });

  it("V-09g puts Publicação right after Revisão and QA as Aguardando você on a reviewed PRD route", async () => {
    reviewedRoute();
    publicationGet.mockResolvedValue(stageOf());
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...REVIEWED_TABS, "RegressãoPendente", "PublicaçãoAguardando você"]);
  });

  it("V-09g puts Publicação at the end of a direct route and follows the publication state", async () => {
    publicationGet.mockResolvedValue(stageOf({ available: false, blockReason: "publishing", latest: publicationOf() }));
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "PublicaçãoEm andamento"]);
  });

  it("V-09g shows Publicação as Concluída once published and hides it while nothing is available nor started", async () => {
    publicationGet.mockResolvedValue(stageOf({ latest: openedOf() }));
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "PublicaçãoConcluída"]);
    cleanup();
    publicationGet.mockResolvedValue(stageOf({ available: false, blockReason: "review_not_approved" }));
    await mountStages(withSessions([]));
    expect(allTabNames()).toEqual(["PlanejamentoConcluída", "DetalhesFonte, permissões e contas"]);
    expect(screen.queryByRole("region", { name: "Publicação" })).toBeNull();
  });

  it("V-11b keeps the existing tabs and their order when there is no publication", async () => {
    reviewedRoute();
    publicationGet.mockResolvedValue(stageOf({ available: false, blockReason: "review_not_approved" }));
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...REVIEWED_TABS, "RegressãoPendente"]);
  });

  it("V-09e hides Iniciar revisão and Iniciar sessão once the worktree was removed", async () => {
    reviewedRoute();
    publicationGet.mockResolvedValue(stageOf({ latest: openedOf() }));
    await mountStages(withSessions([]));
    await openTab(/^Revisão/);
    expect(screen.getByRole("button", { name: "Iniciar revisão" })).toBeTruthy();
    await openTab(/^Planejamento/);
    expect(screen.getByRole("button", { name: "Iniciar sessão" })).toBeTruthy();
    cleanup();
    publicationGet.mockResolvedValue(closedStage());
    await mountStages(withSessions([]));
    await openTab(/^Revisão/);
    expect(screen.queryByRole("button", { name: "Iniciar revisão" })).toBeNull();
    await openTab(/^Planejamento/);
    expect(screen.queryByRole("button", { name: "Iniciar sessão" })).toBeNull();
  });

  it("V-05g leaves the bars of Tarefas, Revisão, QA and Publicação without any operational button once the worktree was removed", async () => {
    reviewedRoute();
    publicationGet.mockResolvedValue(closedStage());
    await mountStages(withSessions([]));
    for (const name of [/^Tarefas/, /^Revisão/, /^QA/, /^Publicação/]) {
      await openTab(name);
      expect(within(screen.getByRole("region", { name: "Estado e ações da etapa" })).queryAllByRole("button")).toEqual([]);
    }
  });
});
