import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { artifactOf, sessionOf } from "@/test/execution";
import { planItemOf, planOf } from "@/test/plan";
import { listedTask, moveTo } from "@/test/planEditor";
import { mountTasksTab } from "@/test/tasksTab";
import { approvedDetail } from "@/test/tasks";
import { FOLDER, setOf, taskOf, viewOf } from "@/test/taskSet";

const FOUR = ["01", "02", "03", "04"].map((number, index) => planItemOf(`00000000-0000-4000-8000-00000000000${index + 1}`, [`task_${number}`]));
const SET = setOf(["01", "02", "03", "04"].map((number) => taskOf(number)));
const bar = () => within(screen.getByRole("region", { name: "Estado e ações da etapa" }));
const plan = () => screen.queryByRole("region", { name: "Plano de execução" });
const tasks = () => within(screen.getByRole("list", { name: "Tarefas" })).getAllByRole("listitem");
const places = () => tasks().map((row) => within(row).getByText(/^(Sessão \d|Sem sessão)/).textContent);
const filter = (name: RegExp) => screen.getByRole("button", { name });
const generating = () => ({ ...approvedDetail(), execution: { sessions: [sessionOf({ purpose: "generate_tasks", status: "running" })], artifacts: [] } });

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("TasksWorkspace", () => {
  it("CA-01 shows the tasks and the plan together, without sub-tabs", async () => {
    const view = viewOf(setOf(SET.tasks, { otherFolders: ["docs/specs/old"] }));
    await mountTasksTab({ view, plan: planOf(FOUR, { stale: true }) });
    expect(tasks()).toHaveLength(4);
    expect(within(plan()!).getByText("As tarefas mudaram desde que o plano foi salvo. Revise o plano.")).toBeTruthy();
    expect(within(plan()!).getByRole("list", { name: "Sessões do plano" })).toBeTruthy();
    expect(screen.getByText("Há outro conjunto de tarefas em docs/specs/old.")).toBeTruthy();
    expect(screen.queryByRole("tablist", { name: "Seções de Tarefas" })).toBeNull();
    expect(bar().getByRole("button", { name: "Executar o plano" })).toBeTruthy();
  });

  it("CA-03 says where each task is in the draft and follows the changes without reordering", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(FOUR.slice(0, 2), { unassigned: ["task_03", "task_04"] }) });
    expect(places()).toEqual(["Sessão 1", "Sessão 2", "Sem sessão", "Sem sessão"]);
    await moveTo(["01", "04"], /^Sessão 2/);
    expect(places()).toEqual(["Sessão 2", "Sessão 2", "Sem sessão", "Sessão 2"]);
    expect(tasks()[0]).toBe(listedTask("Tarefa 01"));
  });

  it("CA-04 filters the tasks in no session, with the counts and a message when there is none", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(FOUR.slice(0, 3), { unassigned: ["task_04"] }) });
    expect(filter(/^Todas 4$/).getAttribute("aria-pressed")).toBe("true");
    await userEvent.click(filter(/^Sem sessão 1$/));
    expect(tasks()).toEqual([listedTask("Tarefa 04")]);
    await moveTo(["04"], /^Nova sessão$/);
    expect(screen.queryByRole("list", { name: "Tarefas" })).toBeNull();
    expect(screen.getByText("Todas as tarefas estão em uma sessão.")).toBeTruthy();
    expect(filter(/^Sem sessão 0$/)).toBeTruthy();
  });

  it("CA-16 shows the empty state without a set, with no plan and no error", async () => {
    await mountTasksTab({ view: viewOf(null), detail: generating() });
    expect(bar().getByText("Nenhuma tarefa gerada ainda.")).toBeTruthy();
    expect(bar().getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
    expect([plan(), screen.queryByRole("alert")]).toEqual([null, null]);
  });

  it("CA-16 shows the reason and the files of an unreadable set, without the plan", async () => {
    const detail = { ...approvedDetail(), execution: { sessions: [], artifacts: [artifactOf({ id: "a2", path: `${FOLDER}/_tasks.md`, skill: "spec-to-tasks" })] } };
    await mountTasksTab({ view: viewOf(setOf([], { problem: "o grafo de tarefas está ausente" })), detail });
    expect(screen.getAllByText("Não foi possível ler o _tasks.md: o grafo de tarefas está ausente.").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /_tasks\.md/ })).toBeTruthy();
    expect(plan()).toBeNull();
  });

  it("CA-16 keeps the tasks, without a place, when only the plan fails to load", async () => {
    vi.mocked(trpc.tasks.plan.get.query).mockRejectedValue(new Error("falhou"));
    await mountTasksTab({ view: viewOf(SET) });
    expect(tasks()).toHaveLength(4);
    expect(screen.queryByText("Sem sessão")).toBeNull();
    expect(screen.getAllByRole("alert")[0]!.textContent).toBe("Não foi possível carregar o plano agora. Tentaremos de novo.");
  });

  it("CA-17 keeps the session controls in the card and none of them in the bar", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(FOUR) });
    expect(within(plan()!).getAllByRole("button", { name: "Iniciar" })).toHaveLength(4);
    for (const name of [/^Iniciar$/, /^Opções/, /^Nova sessão$/]) expect(bar().queryByRole("button", { name })).toBeNull();
  });
});
