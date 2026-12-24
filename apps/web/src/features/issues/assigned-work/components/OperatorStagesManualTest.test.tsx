import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sessionOf } from "@/test/execution";
import { MANUAL_TEST_SESSION_ID, failedOf, generatingOf, manualTestViewOf } from "@/test/manualTest";
import { allTabNames, mountStages, qaGet, reviewGet, selectedTab, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { qaOf } from "@/test/qa";
import { stageOf } from "@/test/publication";
import { cycleOf, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { trpc } from "@/lib/trpc/client";

const manualTestGet = vi.mocked(trpc.manualTest.get.query);
const BEFORE_MANUAL_TEST = ["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoConcluída", "QAPendente"];
const waitingGeneration = () => withSessions([sessionOf({ id: MANUAL_TEST_SESSION_ID, status: "waiting", runtime: "flow_dev", purpose: "manual_test" })]);
const openManualTestTab = () => userEvent.click(screen.getByRole("tab", { name: /^Teste manual/ }));

beforeEach(() => {
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
  reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" })));
  qaGet.mockReset().mockResolvedValue(qaOf(null));
  taskApi.publication.get.query.mockResolvedValue(stageOf());
});

describe("OperatorStages manual test tab", () => {
  it("V-11a puts Teste manual between QA and Publicação when there is a generation", async () => {
    manualTestGet.mockResolvedValue(manualTestViewOf());
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...BEFORE_MANUAL_TEST, "Teste manualConcluída", "RegressãoPendente", "PublicaçãoAguardando você"]);
  });

  it("V-11b keeps the same tabs and the same initial tab as today when there is no generation", async () => {
    manualTestGet.mockResolvedValue(null);
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...BEFORE_MANUAL_TEST, "RegressãoPendente", "PublicaçãoAguardando você"]);
    const initial = selectedTab();
    expect(allTabNames().some((name) => name?.startsWith("Teste manual"))).toBe(false);
    expect(initial).toBe("TarefasConcluída");
  });

  it("V-11b opens the same initial tab when the instructions are ready", async () => {
    manualTestGet.mockResolvedValue(manualTestViewOf());
    await mountStages(withSessions([]));
    expect(selectedTab()).toBe("TarefasConcluída");
  });

  it("V-11b never makes Teste manual the initial tab, even with its generation session running", async () => {
    manualTestGet.mockResolvedValue(generatingOf({ ready: null }));
    await mountStages(withSessions([sessionOf({ status: "running", runtime: "flow_dev", purpose: "manual_test" })]));
    expect(tabNames()).toContain("Teste manualEm andamento");
    expect(selectedTab()).toBe("TarefasConcluída");
  });

  it("shows Teste manual as Aguardando você when the generation session asks something", async () => {
    manualTestGet.mockResolvedValue(generatingOf({ ready: null }));
    await mountStages(withSessions([sessionOf({ status: "asking", runtime: "flow_dev", purpose: "manual_test" })]));
    expect(tabNames()).toContain("Teste manualAguardando você");
  });

  it.each([
    { name: "ready", view: manualTestViewOf(), tab: "Teste manualConcluída", terminal: "Ver terminal · Encerrada" },
    { name: "failed", view: failedOf("A sessão terminou sem as instruções."), tab: "Teste manualFalhou", terminal: "Ver terminal · Encerrada" },
    { name: "still generating", view: generatingOf({ ready: null }), tab: "Teste manualEm andamento", terminal: "Ver terminal · Em andamento" },
  ])("never asks for the operator while the $name generation session waits to be closed", async ({ view, tab, terminal }) => {
    manualTestGet.mockResolvedValue(view);
    await mountStages(waitingGeneration());
    expect(tabNames()).toContain(tab);
    await openManualTestTab();
    expect(screen.getByRole("button", { name: /^Ver terminal/ }).textContent).toBe(terminal);
  });
});
