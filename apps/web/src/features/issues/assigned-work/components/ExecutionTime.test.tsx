import { act, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { openedOf, stageOf } from "@/test/publication";
import { mountPublication } from "@/test/publicationStage";
import { taskApi } from "@/test/taskApi";
import type { ExecutionTimeView } from "../publicationContract";

const MINUTE = 60_000;
const timeQuery = taskApi.publication.time.query;
const timeOf = (patch: Partial<ExecutionTimeView> = {}): ExecutionTimeView => ({ stages: [{ stage: "planning", ms: 2 * MINUTE }, { stage: "direct_execution", ms: 130 * MINUTE }], totalMs: 132 * MINUTE, partial: true, ...patch });
const section = () => screen.getByRole("region", { name: "Tempo de execução" });

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

beforeEach(() => {
  vi.useFakeTimers();
  taskApi.review.get.query.mockResolvedValue({ agents: [] } as never);
  timeQuery.mockResolvedValue(timeOf());
});

describe("ExecutionTime in the Publicação tab", () => {
  it("CA-09 CA-13 shows the partial total and one line for each stage that ran, in order", async () => {
    await mountPublication(stageOf());
    expect(within(section()).getByText("2 h 12 min").closest("p")!.textContent).toBe("2 h 12 min até agora");
    expect(within(section()).getAllByRole("term").map((term) => term.textContent)).toEqual(["Planejamento", "Execução direta"]);
    expect(within(section()).getAllByRole("definition").map((time) => time.textContent)).toEqual(["2 min", "2 h 10 min"]);
  });

  it("CA-13 grows without reloading and drops the partial text once nothing is running after the PR", async () => {
    timeQuery.mockResolvedValueOnce(timeOf()).mockResolvedValue(timeOf({ totalMs: 133 * MINUTE, partial: false }));
    await mountPublication(stageOf({ latest: openedOf() }));
    expect(section().textContent).toContain("2 h 12 min até agora");
    await advance(30_000);
    expect(within(section()).getByText("2 h 13 min")).toBeDefined();
    expect(section().textContent).not.toContain("até agora");
  });

  it("CA-15 tells that nothing was recorded", async () => {
    timeQuery.mockResolvedValue(timeOf({ stages: [], totalMs: 0 }));
    await mountPublication(stageOf());
    expect(within(section()).getByText("Tempo não registrado")).toBeDefined();
  });

  it("CA-16 shows the time to a reader", async () => {
    await mountPublication(stageOf(), true);
    expect(within(section()).getByText("2 h 12 min")).toBeDefined();
  });

  it("CA-17 keeps the rest of the tab when the time fails, and the last time when a later read fails", async () => {
    timeQuery.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(timeOf()).mockRejectedValue(new Error("offline"));
    await mountPublication(stageOf());
    expect(section().textContent).toContain("Não foi possível carregar o tempo de execução agora.");
    expect(screen.getByRole("button", { name: "Publicar" })).toBeDefined();
    await advance(30_000);
    expect(section().textContent).not.toContain("Não foi possível");
    await advance(30_000);
    expect(within(section()).getByText("2 h 12 min")).toBeDefined();
    expect(section().textContent).toContain("Não foi possível");
  });
});
