import { act, render, screen, waitFor, within } from "@testing-library/react";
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

const getPlan = vi.mocked(trpc.tasks.plan.get.query);
const preflight = vi.mocked(trpc.tasks.terminal.preflight.query);
const open = vi.mocked(trpc.tasks.terminal.open.mutate);
const SCOPE = { projectId: P, taskId: T };
const ITEM = "00000000-0000-4000-8000-0000000000e1";
const SET = setOf([taskOf("01", { status: "in_progress" }), taskOf("02", { dependsOn: ["task_01"] }), taskOf("03", { status: "completed" })]);

async function mount(view: ReturnType<typeof planOf>, props: { reader?: boolean; sessions?: ExecutionSession[] } = {}) {
  getPlan.mockResolvedValue(view);
  const sessions = props.sessions ?? [];
  render(
    <SessionDialogScope scope={SCOPE} sessions={sessions} reader={props.reader ?? false}>
      <PlanEditorHost detail={{ ...approvedDetail(), execution: { sessions, artifacts: [] } }} set={SET} reader={props.reader ?? false} />
    </SessionDialogScope>,
  );
  await act(async () => undefined);
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  preflight.mockResolvedValue(preflightOf({ prompt: "Implemente a tarefa", choice: OPUS_MAX }));
  open.mockResolvedValue({ sessionId: "s1", unavailableIssueImages: 0 });
});

describe("PlanSessionCard states and start", () => {
  it("V-40q announces the blocked session with the missing task, asks to confirm and opens the dialog forcing the start", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_02"], { state: "blocked", blockedBy: [{ taskId: "task_01", status: "in_progress" }] })]));
    expect(screen.getByText("Bloqueada: aguardando 01 (Em andamento)").getAttribute("role")).toBe("status");
    await userEvent.click(screen.getByRole("button", { name: "Iniciar mesmo assim" }));
    expect(screen.getByRole("alert").textContent).toContain("A sessão depende de tarefas ou sessões não concluídas: 01. Iniciar mesmo assim?");
    await userEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Iniciar mesmo assim" }));
    const dialog = await screen.findByRole("dialog", { name: "Iniciar a sessão do plano" });
    await within(dialog).findByLabelText("Prompt");
    await userEvent.click(within(dialog).getByRole("button", { name: "Iniciar sessão" }));
    await waitFor(() => expect(open).toHaveBeenCalledOnce());
    expect(open.mock.calls[0]![0].purpose).toEqual({ kind: "plan_item", planItemId: ITEM, force: true });
  });

  it("V-40q does not open the dialog when the person cancels the confirmation", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_02"], { state: "blocked", blockedBy: [{ taskId: "task_01", status: "in_progress" }] })]));
    await userEvent.click(screen.getByRole("button", { name: "Iniciar mesmo assim" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("button", { name: "Iniciar mesmo assim" })).toBeTruthy();
    expect(preflight).not.toHaveBeenCalled();
  });

  it("V-40q writes who started with open dependencies, and when, once the session started", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_02"], { state: "running", started: true, forced: { by: "Ana", at: "2026-11-23T15:10:00" } })]));
    expect(screen.getByText("Iniciada com dependências abertas por Ana às 15:10")).toBeTruthy();
  });

  it("V-40r shows an ended session with its open tasks and Iniciar de novo, which opens the same item without force", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_01", "task_03"], { state: "ended", started: true, latestSessionId: "s9" })]));
    expect(screen.getByText("Encerrada · 1 tarefa não concluída")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Iniciar de novo" }));
    await screen.findByRole("dialog", { name: "Iniciar a sessão do plano" });
    expect(preflight).toHaveBeenCalledWith({ ...SCOPE, purpose: { kind: "plan_item", planItemId: ITEM } });
  });

  it("V-40r shows the running session with its Ver terminal button, which opens that session, and without a start button", async () => {
    const session = sessionOf({ id: "s9", status: "running", purpose: "plan_item", planItemId: ITEM, events: [eventOf({ summary: "git status" })] });
    await mount(planOf([planItemOf(ITEM, ["task_01"], { state: "running", started: true, latestSessionId: "s9" })]), { sessions: [session] });
    expect(screen.getByText("Em execução")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Iniciar/ })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Ver terminal · Em andamento" }));
    const dialog = screen.getByRole("dialog", { name: "Terminal" });
    expect(within(dialog).getByRole("tab", { selected: true }).textContent).toContain("Sessão do plano");
    expect(within(dialog).getByText("Rodou: git status")).toBeTruthy();
  });

  it("V-40r shows a ready session with Iniciar and a completed one without it", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_01"], { state: "ready" }), planItemOf("00000000-0000-4000-8000-0000000000e2", ["task_03"], { state: "done", started: true })]));
    expect(screen.getByText("Pronta")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Plano de execução" })).getByText("Concluída")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Iniciar/ })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Iniciar" })).toBeTruthy();
  });

  it("shows the states to a person who only reads, without any start button", async () => {
    await mount(planOf([planItemOf(ITEM, ["task_01"], { state: "ready" })], { canEdit: false }));
    expect(screen.getByText("Pronta")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Iniciar/ })).toBeNull();
  });

  it("CA-12 folds the model and the options, and keeps the conditions, the state and the start in sight", async () => {
    await mount(planOf([planItemOf("00000000-0000-4000-8000-0000000000e2", ["task_01"]), planItemOf(ITEM, ["task_02"], { state: "blocked", blockedBy: [{ taskId: "task_01", status: "in_progress" }] })]));
    const card = within(screen.getByRole("listitem", { name: "Sessão 2" }));
    expect(card.getByText("Claude Code · Opus · Máximo")).toBeTruthy();
    expect(card.queryByLabelText("Modelo")).toBeNull();
    for (const name of ["Subir", "Descer", "Remover sessão"]) expect(card.queryByRole("button", { name })).toBeNull();
    expect(card.queryByRole("group", { name: "Começa depois de" })).toBeNull();
    expect(card.getByText("Aguarda a tarefa 01 (Sessão 1)")).toBeTruthy();
    expect(card.getByText("Bloqueada: aguardando 01 (Em andamento)")).toBeTruthy();
    expect(card.getByRole("button", { name: "Iniciar mesmo assim" })).toBeTruthy();
    await userEvent.click(card.getByRole("button", { name: "Alterar o agente da Sessão 2" }));
    expect(card.getByLabelText("Modelo")).toBeTruthy();
    await userEvent.click(card.getByRole("button", { name: "Opções da Sessão 2" }));
    for (const name of ["Subir", "Descer", "Remover sessão"]) expect(card.getByRole("button", { name })).toBeTruthy();
    expect(card.getByRole("group", { name: "Começa depois de" })).toBeTruthy();
  });
});
