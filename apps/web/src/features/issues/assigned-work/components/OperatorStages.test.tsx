import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView, requestView } from "@/test/comprehensionView";
import { openedMode, serveDocument } from "@/test/documentReading";
import { eventOf, sessionOf } from "@/test/execution";
import { planItemOf, planOf } from "@/test/plan";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { mountStages as mount, running, selectedTab, tabNames, taskSetGet as get, withSessions } from "@/test/operatorStages";

const PLAN_ITEM = "00000000-0000-4000-8000-0000000000e1";

async function mountWithOlderPlanSession() {
  get.mockResolvedValue(viewOf(setOf([taskOf("01")])));
  vi.mocked(trpc.tasks.plan.get.query).mockResolvedValue(planOf([planItemOf(PLAN_ITEM, ["task_01"], { state: "ended", started: true, latestSessionId: "s2" })]));
  const newest = sessionOf({ id: "s1", status: "ended", userName: "Bruno", events: [eventOf({ summary: "pnpm lint" })] });
  const older = sessionOf({ id: "s2", status: "ended", userName: "Carla", purpose: "plan_item", planItemId: PLAN_ITEM, endedAt: "2026-11-21T11:00:00.000Z", events: [eventOf({ summary: "git status" })] });
  await mount(withSessions([newest, older]));
}

const terminalDialog = () => screen.getByRole("dialog", { name: "Terminal" });

describe("OperatorStages tabs with tasks", () => {
  it("V-40f puts Spec and Tarefas after the planning, has no execution tab, and opens on Tarefas when no session is active", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01")])));
    await mount(withSessions([sessionOf({ status: "ended", runtime: "terminal" })]));
    expect(tabNames()).toEqual(["PlanejamentoConcluída", "SpecConcluída", "TarefasEm andamento", "RevisãoPendente"]);
    expect(selectedTab()).toBe("TarefasEm andamento");
  });

  it("opens on the stage of the active session without opening the terminal dialog", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01")])));
    await mount(withSessions([sessionOf({ status: "running", purpose: "route" })]));
    expect(selectedTab()).toBe("PlanejamentoConcluída");
    expect(screen.queryByRole("dialog", { name: "Terminal" })).toBeNull();
  });

  it("marks the stage tab of a session waiting for the operator as Aguardando você", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01")])));
    await mount(withSessions([sessionOf({ status: "asking", purpose: "plan_item", planItemId: PLAN_ITEM })]));
    expect(selectedTab()).toBe("TarefasAguardando você");
  });

  it("V-40f shows the tab as Concluída when every task is completed", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed" }), taskOf("02", { status: "completed" })])));
    await mount(withSessions([]));
    expect(tabNames()).toContain("TarefasConcluída");
  });

  it("V-40a shows the tab as pending when there is a spec and no set yet", async () => {
    get.mockResolvedValue(viewOf(null));
    await mount(withSessions([]));
    expect(tabNames()).toContain("TarefasPendente");
  });

  it("opens on the Spec tab when the spec is captured and no task was generated yet", async () => {
    get.mockResolvedValue(viewOf(null));
    await mount(withSessions([]));
    expect(selectedTab()).toBe("SpecConcluída");
  });

  it("B-38 hides the tab when there is neither a spec nor a set", async () => {
    get.mockResolvedValue(viewOf(null, []));
    await mount(withSessions([running()]));
    expect(screen.queryAllByRole("tab").some((tab) => tab.textContent?.startsWith("Tarefas"))).toBe(false);
  });

  it("REQ-024 shows the same tab to a member who only follows the work", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01")])));
    await mount(withSessions([]), false);
    expect(tabNames()).toContain("TarefasEm andamento");
  });

  it("REQ-104 opens, from the plan card, the dialog on the plan session even when a newer session exists", async () => {
    await mountWithOlderPlanSession();
    await userEvent.click(screen.getByRole("button", { name: "Ver terminal · Encerrada" }));
    const dialog = terminalDialog();
    expect(within(dialog).getAllByRole("tab")).toHaveLength(2);
    expect(within(dialog).getByRole("tab", { selected: true }).textContent).toContain("Sessão do plano");
    expect(within(dialog).getByText("Rodou: git status")).toBeTruthy();
  });

  it("closes the dialog without leaving the stage and lets the person switch sessions inside it", async () => {
    await mountWithOlderPlanSession();
    await userEvent.click(screen.getByRole("button", { name: "Ver terminal · Encerrada" }));
    await userEvent.click(within(terminalDialog()).getByRole("tab", { selected: false }));
    expect(within(terminalDialog()).getByText("Rodou: pnpm lint")).toBeTruthy();
    await userEvent.click(within(terminalDialog()).getByRole("button", { name: "Voltar ao trabalho" }));
    expect(screen.queryByRole("dialog", { name: "Terminal" })).toBeNull();
    expect(selectedTab()).toBe("TarefasEm andamento");
  });

  it.each([
    ["queued", requestView()],
    ["failed", requestView({ state: "failed", reason: "timeout" })],
  ])("CA-16 keeps the stage actions available with a %s experience", async (_state, request) => {
    get.mockResolvedValue(viewOf(null));
    serveDocument(comprehensionView({ request }));
    await mount(withSessions([]));
    expect(selectedTab()).toBe("SpecConcluída");
    await openedMode();
    const bar = screen.getByRole("region", { name: "Estado e ações da etapa" });
    expect((within(bar).getByRole("button", { name: "Gerar tarefas" }) as HTMLButtonElement).disabled).toBe(false);
    expect(within(bar).queryByText(/experiência/i)).toBeNull();
  });
});
