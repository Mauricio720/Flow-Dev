import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { eventOf, sessionOf } from "@/test/execution";
import { planItemOf, planOf } from "@/test/plan";
import { P, T, approvedDetail } from "@/test/tasks";
import { setOf, taskOf } from "@/test/taskSet";
import { OPUS_MAX, preflightOf } from "@/test/terminal";
import type { ExecutionSession } from "../executionContract";
import { PlanEditorHost } from "@/test/PlanEditorHost";
import { SessionDialogScope } from "./SessionDialogScope";

const SCOPE = { projectId: P, taskId: T };
const ITEM = "00000000-0000-4000-8000-0000000000e1";
const SET = setOf([taskOf("01")]);
const ATTACHMENT = { name: "erro.png", contentType: "image/png", byteSize: 2048, availableUntil: "2026-12-04T10:00:00.000Z", removed: false };

async function mount(state: "ready" | "running", sessions: ExecutionSession[]) {
  vi.mocked(trpc.tasks.plan.get.query).mockResolvedValue(planOf([planItemOf(ITEM, ["task_01"], { state, started: state === "running", latestSessionId: state === "running" ? "s9" : null })]));
  render(
    <SessionDialogScope scope={SCOPE} sessions={sessions} reader={false}>
      <PlanEditorHost detail={{ ...approvedDetail(), execution: { sessions, artifacts: [] } }} set={SET} reader={false} />
    </SessionDialogScope>,
  );
  await act(async () => undefined);
}

const runningSession = () => sessionOf({ id: "s9", purpose: "plan_item", planItemId: ITEM, attachments: [ATTACHMENT], account: { kind: "own", label: "Trabalho", removed: false }, events: [eventOf({ summary: "git status" })] });

beforeEach(() => {
  vi.mocked(trpc.tasks.terminal.preflight.query).mockResolvedValue(preflightOf({ prompt: "Implemente a tarefa", choice: OPUS_MAX }));
  vi.mocked(trpc.tasks.terminal.open.mutate).mockResolvedValue({ sessionId: "s9", unavailableIssueImages: 0 });
});

describe("SessionDialog", () => {
  it("opens by itself on the started session once the launch succeeds", async () => {
    await mount("ready", [runningSession()]);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar" }));
    const launch = await screen.findByRole("dialog", { name: "Iniciar a sessão do plano" });
    await userEvent.click(within(launch).getByRole("button", { name: "Iniciar sessão" }));
    const dialog = await screen.findByRole("dialog", { name: "Terminal" });
    expect(within(dialog).getByRole("tab", { selected: true }).textContent).toContain("Sessão do plano");
  });

  it("shows the account, the events and the attachments of the session", async () => {
    await mount("running", [runningSession()]);
    await userEvent.click(screen.getByRole("button", { name: /^Ver terminal/ }));
    const dialog = screen.getByRole("dialog", { name: "Terminal" });
    expect(within(dialog).getByText("Conta: Trabalho")).toBeTruthy();
    expect(within(dialog).getByText("Rodou: git status")).toBeTruthy();
    expect(within(within(dialog).getByRole("list", { name: "Anexos da sessão" })).getByText(/erro\.png/)).toBeTruthy();
  });

  it("closes on Escape and gives the focus back to the button that opened it", async () => {
    await mount("running", [runningSession()]);
    const button = screen.getByRole("button", { name: /^Ver terminal/ });
    await userEvent.click(button);
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: "Terminal" })).toBeNull();
    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(document.activeElement).toBe(button);
  });

  it("CA-03 switches between sessions and closes by the button, giving the focus back", async () => {
    await mount("running", [runningSession(), sessionOf({ id: "s8", purpose: "review", openedAt: "2026-11-21T10:00:00.000Z" })]);
    const button = screen.getByRole("button", { name: /^Ver terminal/ });
    await userEvent.click(button);
    const dialog = screen.getByRole("dialog", { name: "Terminal" });
    await userEvent.click(within(dialog).getByRole("tab", { name: /^Revisão/ }));
    expect(within(dialog).getByRole("tab", { selected: true }).textContent).toContain("Revisão");
    expect(within(dialog).queryByText("Rodou: git status")).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", { name: "Voltar ao trabalho" }));
    expect(screen.queryByRole("dialog", { name: "Terminal" })).toBeNull();
    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(document.activeElement).toBe(button);
  });
});
