import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { qaContentOf, qaCycleOf, qaOf, qaPlanOf, qaRoundOf } from "@/test/qa";
import { cycleOf, reviewOf } from "@/test/review";
import { timelineOf } from "@/test/session";
import { stageOf } from "@/test/publication";
import { taskApi } from "@/test/taskApi";
import { allTabNames, mountStages, qaGet, reviewGet, running, selectedTab, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import type { QaCycleView } from "../qaContract";

const TABS_BEFORE_QA = ["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoConcluída"];

function reviewedWork(reviewState: "approved" | "accepted" | "reviewing" = "accepted") {
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
  reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: reviewState })));
}

const serveQa = (cycle: QaCycleView | null, reason: "review_not_approved" | "review_active" | "qa_active" | null = null) => qaGet.mockResolvedValue(qaOf(cycle, { gate: { open: reason === null && cycle === null, reason } }));

beforeEach(() => {
  qaGet.mockReset();
  taskApi.publication.get.query.mockResolvedValue(stageOf({ available: false, blockReason: "review_not_approved" }));
  vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf());
  taskApi.qa.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  taskApi.qa.plan.query.mockReset().mockResolvedValue(qaPlanOf());
});

describe("OperatorStages QA tab", () => {
  it.each(["approved", "accepted"] as const)("V-10i puts QA right after Revisão when the review is %s", async (state) => {
    reviewedWork(state);
    serveQa(null);
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([`PlanejamentoConcluída`, "SpecConcluída", "TarefasConcluída", state === "approved" ? "RevisãoAguardando você" : "RevisãoConcluída", "QAPendente", "RegressãoPendente"]);
  });

  it("V-10i keeps the tab and the previous QA when a new review is running, with the start closed", async () => {
    reviewedWork("reviewing");
    serveQa(qaCycleOf({ state: "approved", round: 2, rounds: [qaRoundOf(1), qaRoundOf(2, { verdict: "approved" })] }), "review_active");
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoEm andamento", "QAConcluída"]);
    await userEvent.click(screen.getByRole("tab", { name: /^QA/ }));
    expect(await screen.findByText("Aprovado na rodada 2")).toBeTruthy();
    expect(screen.getByText("Há uma revisão em andamento neste trabalho.")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Iniciar QA" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("V-10i opens on QA while its cycle is not final, even with an active session", async () => {
    reviewedWork();
    serveQa(qaCycleOf({ state: "executing", stepRole: "execute" }), "qa_active");
    await mountStages(withSessions([running()]));
    expect(selectedTab()).toBe("QAEm andamento");
  });

  it("V-10j has no QA tab and offers no start without an approved review or a previous QA", async () => {
    reviewedWork("reviewing");
    serveQa(null, "review_not_approved");
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoEm andamento"]);
    expect(screen.queryByRole("button", { name: "Iniciar QA" })).toBeNull();
  });

  it("V-10j keeps a direct route without a review out of QA", async () => {
    taskSetGet.mockResolvedValue(viewOf(null, []));
    serveQa(null, "review_not_approved");
    await mountStages(withSessions([]));
    expect(allTabNames()).toEqual(["PlanejamentoConcluída", "DetalhesFonte, permissões e contas"]);
    expect(screen.queryByRole("region", { name: "QA da feature" })).toBeNull();
    expect(qaGet).not.toHaveBeenCalled();
  });

  it("V-10j gives a direct route with an approved review the QA tab by the same data condition", async () => {
    const direct = sessionOf({ status: "ended", runtime: "flow_dev", route: "direct_execution" });
    taskSetGet.mockResolvedValue(viewOf(null, []));
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" }), { basis: null, tasks: { total: 0, completed: 0 } }));
    serveQa(null);
    await mountStages({ ...withSessions([direct]), planning: { ...withSessions([]).planning, routeSwitch: null } });
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "RevisãoConcluída", "QAPendente", "RegressãoPendente"]);
  });

  it.each([
    [null, "QAPendente"],
    [qaCycleOf({ state: "stopped" }), "QAPendente"],
    [qaCycleOf({ state: "reviewing" }), "QAEm andamento"],
    [qaCycleOf({ state: "executing", stepRole: "execute" }), "QAEm andamento"],
    [qaCycleOf({ state: "reviewing", needsAnswer: true }), "QAAguardando você"],
    [qaCycleOf({ state: "caveats" }), "QAAguardando você"],
    [qaCycleOf({ state: "failed", failure: "x" }), "QAFalhou"],
    [qaCycleOf({ state: "accepted" }), "QAConcluída"],
  ])("V-10k labels the QA tab of %j as %s", async (cycle, label) => {
    reviewedWork();
    serveQa(cycle);
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...TABS_BEFORE_QA, label, "RegressãoPendente"]);
  });

  it("V-10k tells a member that the operator is awaited", async () => {
    reviewedWork();
    serveQa(qaCycleOf({ state: "caveats" }));
    await mountStages(withSessions([]), false);
    expect(tabNames()).toEqual([...TABS_BEFORE_QA, "QAAguardando a pessoa operadora", "RegressãoPendente"]);
  });
});
