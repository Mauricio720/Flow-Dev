import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buttonNames, mount, POLL_MS, serve, stageBarRegion } from "@/test/reviewStage";
import { CYCLE_ID, EXECUTE_SESSION_ID, REVIEW_SESSION_ID, cycleOf, reviewOf } from "@/test/review";
import { sessionOf } from "@/test/execution";
import { timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { terminalRejection } from "@/test/terminal";
import type { ReviewState } from "../reviewContract";

const reviewApi = taskApi.review;

beforeEach(() => {
  reviewApi.get.query.mockReset();
  reviewApi.request.mutate.mockReset();
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("ReviewStage actions", () => {
  it.each([["reviewing", ["Parar revisão"]], ["executing", ["Parar revisão"]], ["caveats", ["Pedir correção", "Aceitar ressalvas"]], ["failed", ["Encerrar revisão", "Tentar de novo"]]] as [ReviewState, string[]][])("V-11a offers only the actions of %s", async (state, expected) => {
    serve(cycleOf({ state, failure: "A sessão foi interrompida ou encerrada antes de terminar a etapa.", step: { role: "review", sessionId: null, sessionStatus: null, batch: null } }));
    mount([]);
    await screen.findByRole("region", { name: "Revisão da feature" });
    expect(buttonNames(stageBarRegion())).toEqual(expected);
  });

  it.each(["approved", "accepted", "stopped"] as ReviewState[])("V-11a offers Iniciar revisão in the bar after %s and keeps the form out of the panel", async (state) => {
    serve(cycleOf({ state }));
    mount([]);
    expect(await within(stageBarRegion()).findByRole("button", { name: "Iniciar revisão" })).toBeTruthy();
    expect(screen.queryByRole("group", { name: "Revisão" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Parar revisão" })).toBeNull();
  });

  it("V-11a shows Aplicando… and no action while a request waits for the service", async () => {
    serve(cycleOf({ state: "reviewing", pendingAction: "stop" }));
    mount([]);
    expect(within(await screen.findByRole("region", { name: "Estado e ações da etapa" })).getByText("Aplicando…")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Parar revisão" })).toBeNull();
  });

  it("V-11a stops after the confirmation, sending the revision that was on screen", async () => {
    serve(cycleOf({ state: "executing", revision: 5 }));
    reviewApi.request.mutate.mockResolvedValue(cycleOf({ pendingAction: "stop" }));
    mount([]);
    await userEvent.click(await screen.findByRole("button", { name: "Parar revisão" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Parar a revisão" }));
    await waitFor(() => expect(reviewApi.request.mutate).toHaveBeenCalledWith(expect.objectContaining({ cycleId: CYCLE_ID, revision: 5, action: "stop" })));
  });

  it("V-11a tells the operator the review changed and reads again", async () => {
    serve(cycleOf({ state: "failed", failure: "motivo" }));
    reviewApi.request.mutate.mockRejectedValue(terminalRejection("review_cycle_changed", "A revisão mudou. Veja o estado atual.", "CONFLICT"));
    mount([]);
    await userEvent.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    expect((await screen.findByRole("alert")).textContent).toBe("A revisão mudou. Veja o estado atual.");
    expect(reviewApi.get.query.mock.calls.length).toBeGreaterThanOrEqual(2);
  });
});

describe("ReviewStage accessibility", () => {
  afterEach(() => vi.useRealTimers());

  it("V-11g announces the change of step inside a polite live region", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    reviewApi.get.query.mockResolvedValueOnce(reviewOf(cycleOf({ state: "reviewing" }))).mockResolvedValue(reviewOf(cycleOf({ state: "executing" })));
    mount([]);
    await act(async () => undefined);
    const live = screen.getByText(/Rodada 1 · Revisando/).closest("[aria-live]");
    expect(live?.getAttribute("aria-live")).toBe("polite");
    await act(async () => { await vi.advanceTimersByTimeAsync(POLL_MS); });
    expect(live?.textContent).toContain("Rodada 1 · Executando com Claude Code · Opus · Máximo");
    for (const button of screen.getAllByRole("button")) expect(button.textContent?.trim() || button.getAttribute("aria-label")).toBeTruthy();
  });
});

describe("ReviewStage fix sessions", () => {
  const WHOLE_REPORT_SESSION_ID = "00000000-0000-4000-8000-0000000000e3";
  const sessions = [
    sessionOf({ id: EXECUTE_SESSION_ID, runtime: "flow_dev", purpose: "review_execute", fixLabel: "backend", openedAt: "2026-11-25T10:20:00.000Z" }),
    sessionOf({ id: WHOLE_REPORT_SESSION_ID, runtime: "flow_dev", purpose: "review_execute", fixLabel: "(padrão)", openedAt: "2026-11-25T10:10:00.000Z" }),
    sessionOf({ id: REVIEW_SESSION_ID, runtime: "flow_dev", purpose: "review", openedAt: "2026-11-25T10:00:00.000Z" }),
  ];

  it("V-12h opens the session of the current batch and names each fix session after its type", async () => {
    const batch = { position: 2, total: 3, number: 2, label: "backend", agent: "claude" as const };
    serve(cycleOf({ state: "executing", step: { role: "execute", sessionId: EXECUTE_SESSION_ID, sessionStatus: "running", batch } }));
    mount(sessions);
    await userEvent.click(await screen.findByRole("button", { name: /^Ver terminal/ }));
    await waitFor(() => expect(taskApi.session.timeline.query).toHaveBeenLastCalledWith(expect.objectContaining({ sessionId: EXECUTE_SESSION_ID })));
    const tabs = within(screen.getByRole("tablist", { name: "Sessões do trabalho" })).getAllByRole("tab");
    expect(tabs.find((tab) => tab.getAttribute("aria-selected") === "true")?.querySelector("span")?.textContent).toBe("Correção da revisão · backend");
    expect(tabs.map((tab) => tab.querySelector("span")?.textContent)).toEqual(["Correção da revisão · backend", "Correção da revisão · padrão", "Revisão"]);
  });
});
