import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mount, openSubTab, POLL_MS, serve } from "@/test/reviewStage";
import { EXECUTE_SESSION_ID, cycleOf, reviewOf, roundOf } from "@/test/review";
import { CRITERIA_PATH, timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { OPUS_MAX } from "@/test/terminal";

const reviewApi = taskApi.review;
const selectedSubTab = () => within(screen.getByRole("tablist", { name: "Seções da Revisão" })).getAllByRole("tab").find((tab) => tab.getAttribute("aria-selected") === "true")?.textContent;

beforeEach(() => {
  reviewApi.get.query.mockReset();
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("Review sub-tabs", () => {
  afterEach(() => vi.useRealTimers());

  it("V-07h says there is no round yet in Rodadas when the review has no cycle", async () => {
    serve(null);
    mount([]);
    await openSubTab("Rodadas");
    expect(screen.getByText("Nenhuma rodada ainda.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Rodadas" })).toBeNull();
  });

  it("V-07h moves from Rodadas to Andamento when the polling brings a round in progress", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const closed = cycleOf({ state: "approved", pendingAction: "accept", rounds: [roundOf(1, { verdict: "approved" })] });
    const next = cycleOf({ id: "00000000-0000-4000-8000-0000000000d2", state: "reviewing", round: 1, rounds: [] });
    reviewApi.get.query.mockResolvedValueOnce(reviewOf(closed)).mockResolvedValue(reviewOf(next));
    mount([]);
    await act(async () => undefined);
    expect(selectedSubTab()).toBe("Rodadas");
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
    expect(selectedSubTab()).toBe("Andamento");
  });

  it("V-08d keeps reviewer, fixes, basis and the parts of the round in Andamento", async () => {
    const batches = [{ position: 1, number: 1, label: "backend", complexity: "high", findings: "Validar entrada", choice: OPUS_MAX, state: "running" as const, sessionId: EXECUTE_SESSION_ID }];
    const cycle = cycleOf({ state: "executing", round: 1, basis: "criteria", criteriaPath: CRITERIA_PATH, rounds: [roundOf(1, { batches })] });
    reviewApi.get.query.mockResolvedValue(reviewOf(cycle, { basis: "criteria", criteria: { path: CRITERIA_PATH, approvedBy: "Ana", approvedAt: "2026-11-27T14:10:00.000Z" } }));
    mount([]);
    expect((await screen.findByText("Revisão:")).nextSibling?.textContent).toBe("Claude Code · Opus · Máximo");
    expect(screen.getByText("Correções:").nextSibling?.textContent).toBe("Padrão Claude Code · Opus · Máximo");
    expect(screen.getByText(`Revisa contra: Issue #41 e critérios em ${CRITERIA_PATH}`)).toBeTruthy();
    expect(within(screen.getByRole("list", { name: "Lotes da rodada 1" })).getByRole("listitem").textContent).toBe("Lote 1 · backendhighExecutandoValidar entradaClaude Code · Opus · Máximo");
    expect(screen.queryByRole("list", { name: "Rodadas" })).toBeNull();
  });

  it("V-08d keeps the round list and the report viewer in Rodadas, away from the reviewer and fixes", async () => {
    const rounds = [roundOf(1, { verdict: "approved" })];
    serve(cycleOf({ state: "reviewing", round: 2, rounds }));
    taskApi.artifacts.get.query.mockReset().mockResolvedValue({ path: rounds[0]!.reportPath!, version: 1, skill: "review", sessionId: null, capturedAt: "2026-11-25T10:00:00.000Z", content: "# Relatório da rodada" });
    taskApi.artifacts.list.query.mockReset().mockResolvedValue([]);
    mount([]);
    await openSubTab("Rodadas");
    expect(screen.queryByText("Revisão:")).toBeNull();
    await userEvent.click(within(screen.getByRole("list", { name: "Rodadas" })).getByRole("button", { name: "review-001.md" }));
    await waitFor(() => expect(screen.getByRole("heading", { name: rounds[0]!.reportPath! })).toBeTruthy());
    expect(screen.getByRole("heading", { name: "Relatório da rodada" })).toBeTruthy();
  });
});
