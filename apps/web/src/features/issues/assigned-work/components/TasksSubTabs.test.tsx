import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { sessionOf } from "@/test/execution";
import { planItemOf, planOf } from "@/test/plan";
import { mountTasksTab } from "@/test/tasksTab";
import { approvedDetail } from "@/test/tasks";
import { setOf, taskOf, viewOf } from "@/test/taskSet";

const FOUR = ["01", "02", "03", "04"].map((number, index) => planItemOf(`00000000-0000-4000-8000-00000000000${index + 1}`, [`task_${number}`]));
const SET = setOf(["01", "02", "03", "04"].map((number) => taskOf(number)));
const bar = () => within(screen.getByRole("region", { name: "Estado e ações da etapa" }));
const selectedSubTab = () => within(screen.getByRole("tablist", { name: "Seções de Tarefas" })).getByRole("tab", { selected: true }).textContent;
const planTab = () => screen.getByRole("tab", { name: "Plano de execução" }) as HTMLButtonElement;
const generating = () => ({ ...approvedDetail(), execution: { sessions: [sessionOf({ purpose: "generate_tasks", status: "running" })], artifacts: [] } });

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("Tasks sub-tabs", () => {
  it("V-02h opens on Plano de execução with Executar o plano when a saved plan has 4 sessions", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(FOUR) });
    expect(selectedSubTab()).toBe("Plano de execução");
    expect(bar().getByRole("button", { name: "Executar o plano" })).toBeTruthy();
  });

  it("V-02h opens on Tarefas with the empty phrase and Ver terminal while the tasks are being generated", async () => {
    await mountTasksTab({ view: viewOf(null), detail: generating() });
    expect(selectedSubTab()).toBe("Tarefas");
    expect(bar().getByText("Nenhuma tarefa gerada ainda.")).toBeTruthy();
    expect(bar().getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
  });

  it("V-07g disables Plano de execução without a readable set, with no error", async () => {
    await mountTasksTab({ view: viewOf(null) });
    expect(planTab().disabled).toBe(true);
    await mountTasksTab({ view: viewOf(setOf([], { problem: "o grafo de tarefas está ausente" })) });
    expect(screen.getAllByRole("tab", { name: "Plano de execução" }).every((tab) => (tab as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("V-08c keeps the header, the list and the set notices in Tarefas and the plan pieces in Plano de execução", async () => {
    const view = viewOf(setOf(SET.tasks, { otherFolders: ["docs/specs/old"] }));
    await mountTasksTab({ view, plan: planOf([FOUR[0]!], { stale: true, unassigned: ["task_02"] }) });
    const plan = screen.getByRole("region", { name: "Plano de execução" });
    expect(within(plan).getByText("As tarefas mudaram desde que o plano foi salvo. Revise o plano.")).toBeTruthy();
    expect(within(plan).getByRole("group", { name: "Atalhos do plano" })).toBeTruthy();
    expect(within(plan).getByRole("region", { name: "Sem sessão" })).toBeTruthy();
    expect(within(plan).getByRole("button", { name: "Nova sessão" })).toBeTruthy();
    expect(within(plan).getByRole("list", { name: "Sessões do plano" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Visão geral" })).toBeNull();
    await userEvent.click(screen.getByRole("tab", { name: "Tarefas" }));
    expect(screen.getByRole("button", { name: "Visão geral" })).toBeTruthy();
    expect(screen.getByRole("list", { name: "Tarefas" })).toBeTruthy();
    expect(screen.getByText("Há outro conjunto de tarefas em docs/specs/old.")).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Plano de execução" })).toBeNull();
  });

  it("V-02i keeps the session controls in the card and none of them in the bar", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(FOUR) });
    const card = screen.getByRole("heading", { level: 3, name: /^Sessão 1/ }).closest("li")!;
    expect(within(card).getByRole("button", { name: "Iniciar" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Adicionar tarefas" })).toBeTruthy();
    expect(within(card).getByRole("button", { name: "Remover sessão" })).toBeTruthy();
    expect(within(card).getByLabelText("Modelo")).toBeTruthy();
    for (const name of [/^Iniciar$/, /^Remover sessão$/, /^Adicionar tarefas$/]) expect(bar().queryByRole("button", { name })).toBeNull();
  });
});
