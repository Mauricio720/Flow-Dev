import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { manualTestViewOf } from "@/test/manualTest";
import { mountStages, qaGet, regressionGet, reviewGet, selectedTab, tabNames, taskSetGet, withSessions } from "@/test/operatorStages";
import { stageOf } from "@/test/publication";
import { qaOf } from "@/test/qa";
import { regressionCycleOf, regressionOf } from "@/test/regression";
import { cycleOf, reviewOf } from "@/test/review";
import { taskApi } from "@/test/taskApi";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { REVIEW_POLL_MS } from "../hooks/useReviewPolling";

const BEFORE_REGRESSION = ["PlanejamentoConcluída", "SpecConcluída", "TarefasConcluída", "RevisãoConcluída", "QAPendente", "Teste manualConcluída"];
const PENDING_TEXT = "Publique depois da Regressão aprovada ou aceita";

beforeEach(() => {
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" })])));
  reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "accepted" })));
  qaGet.mockReset().mockResolvedValue(qaOf(null));
  regressionGet.mockReset().mockResolvedValue(regressionOf(null));
  vi.mocked(trpc.manualTest.get.query).mockResolvedValue(manualTestViewOf());
  taskApi.publication.get.query.mockResolvedValue(stageOf());
});

describe("aba Regressão entre as etapas", () => {
  it("V-11d: com a revisão terminada fica entre Teste manual e Publicação", async () => {
    await mountStages(withSessions([]));
    expect(tabNames()).toEqual([...BEFORE_REGRESSION, "RegressãoPendente", "PublicaçãoAguardando você"]);
  });

  it("V-11d: sem revisão terminada e sem Regressão não há aba", async () => {
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "reviewing" })));
    await mountStages(withSessions([]));
    expect(tabNames().some((name) => name?.startsWith("Regressão"))).toBe(false);
  });

  it("V-11d: a Regressão que já existe continua visível com outra revisão em andamento", async () => {
    reviewGet.mockResolvedValue(reviewOf(cycleOf({ state: "reviewing" })));
    regressionGet.mockResolvedValue(regressionOf(regressionCycleOf({ state: "approved" })));
    await mountStages(withSessions([]));
    expect(tabNames()).toContain("RegressãoConcluída");
  });

  it("abre na Regressão enquanto o ciclo dela não terminou", async () => {
    regressionGet.mockResolvedValue(regressionOf(regressionCycleOf({ state: "caveats" })));
    await mountStages(withSessions([]));
    expect(selectedTab()).toBe("RegressãoAguardando você");
  });

  it("V-11e: ao passar de em andamento a aprovada a aba atualiza e a Publicação relê o estado", async () => {
    vi.useFakeTimers();
    regressionGet.mockResolvedValue(regressionOf(regressionCycleOf({ state: "reviewing" })));
    taskApi.publication.get.query.mockResolvedValue(stageOf({ available: false, blockReason: "regression_pending" }));
    await mountStages(withSessions([]));
    expect(tabNames()).toContain("RegressãoEm andamento");
    regressionGet.mockResolvedValue(regressionOf(regressionCycleOf({ state: "approved", revision: 2 })));
    taskApi.publication.get.query.mockResolvedValue(stageOf());
    await act(() => vi.advanceTimersByTimeAsync(REVIEW_POLL_MS));
    expect(tabNames()).toContain("RegressãoConcluída");
    fireEvent.click(screen.getByRole("tab", { name: /^Publicação/ }));
    expect(screen.queryByText(PENDING_TEXT)).toBeNull();
    expect((screen.getByRole("button", { name: "Publicar" }) as HTMLButtonElement).disabled).toBe(false);
  });
});
