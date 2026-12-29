import { describe, expect, it } from "vitest";
import { planItemOf, planOf } from "@/test/plan";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { specBar, tasksBar, type TasksBarInput } from "./tasksBarModel";

const ITEM = "00000000-0000-4000-8000-0000000000e1";
const READABLE = viewOf(setOf([taskOf("01", { status: "completed", miniDone: 3 }), taskOf("02")]));
const run = (patch = {}) => ({ state: "running" as const, reason: null, pausedBy: null, currentItemId: ITEM, revision: 2, ...patch });
const input = (patch: Partial<TasksBarInput> = {}): TasksBarInput => ({ view: READABLE, plan: planOf([planItemOf(ITEM, ["task_01", "task_02"])]), dirty: false, canEdit: true, reader: false, sessionStatus: null, ...patch });

describe("tasksBar", () => {
  it("V-02a offers to generate when there is no set", () => {
    expect(tasksBar(input({ view: viewOf(null), plan: null }))).toEqual({ headline: "Nenhuma tarefa gerada ainda.", primary: "generate", secondary: ["view_terminal"] });
  });

  it("V-02b shows the unreadable set warning without a primary action", () => {
    const view = viewOf(setOf([], { problem: "o grafo de tarefas está ausente" }));
    expect(tasksBar(input({ view, plan: null }))).toEqual({ headline: "Não foi possível ler o _tasks.md: o grafo de tarefas está ausente.", primary: null, secondary: ["regenerate", "view_terminal"] });
  });

  it("V-02c summarizes a readable set and offers to run a saved plan with no run", () => {
    expect(tasksBar(input())).toEqual({ headline: "2 tarefas · 1 concluída · 3 de 6 mini-tarefas", primary: "run", secondary: ["regenerate", "view_terminal"] });
  });

  it("V-02d shows the running session with Pausar, the pause with Retomar, and the finished plan", () => {
    const withRun = (patch: object) => tasksBar(input({ plan: planOf([planItemOf(ITEM, ["task_01"], { started: true })], { run: run(patch) }) }));
    expect(withRun({})).toMatchObject({ headline: "Executando · Sessão 1", primary: "pause" });
    expect(withRun({ state: "paused", reason: "o serviço caiu" })).toMatchObject({ headline: "Pausada: o serviço caiu", primary: "resume" });
    expect(withRun({ state: "completed", currentItemId: null })).toMatchObject({ headline: "Plano concluído", primary: null });
  });

  it("keeps the first sentence of a long pause in the headline and the rest in the note, also for a reader", () => {
    const reason = "Nenhuma sessão pode começar. A Sessão 1 foi interrompida. A Sessão 2 aguarda a Sessão 1.";
    const plan = planOf([planItemOf(ITEM, ["task_01"], { started: true })], { run: run({ state: "paused", reason }) });
    const split = { headline: "Pausada: Nenhuma sessão pode começar.", note: "A Sessão 1 foi interrompida. A Sessão 2 aguarda a Sessão 1." };
    expect(tasksBar(input({ plan }))).toMatchObject(split);
    expect(tasksBar(input({ plan, reader: true }))).toMatchObject({ ...split, primary: null, secondary: ["view_terminal"] });
  });

  it("V-02e shows unsaved changes with Salvar and Recarregar o plano and never offers to run", () => {
    expect(tasksBar(input({ dirty: true }))).toEqual({ headline: "Alterações não salvas", primary: "save", secondary: ["reload"] });
  });

  it("puts the terminal first when the generation session asks or stops without a set", () => {
    const asked = { headline: "Sessão aguardando sua resposta", primary: "view_terminal", secondary: [] };
    expect(tasksBar(input({ sessionStatus: "asking" }))).toEqual(asked);
    expect(tasksBar(input({ sessionStatus: "waiting", view: viewOf(null) }))).toEqual(asked);
    expect(tasksBar(input({ sessionStatus: "asking", reader: true })).headline).toBe("Aguardando a pessoa operadora");
  });

  it("offers to run once the generation turn ended with a readable set", () => {
    const plan = planOf([planItemOf(ITEM, ["task_01"])]);
    expect(tasksBar(input({ plan, sessionStatus: "waiting" })).primary).toBe("run");
  });

  it("gives a reader the state phrase and only the terminal", () => {
    const plan = planOf([planItemOf(ITEM, ["task_01"], { started: true })], { run: run() });
    expect(tasksBar(input({ plan, reader: true, canEdit: false }))).toEqual({ headline: "Executando · Sessão 1", primary: null, secondary: ["view_terminal"] });
  });
});

describe("specBar", () => {
  it("V-05a offers Gerar tarefas for a captured spec without a set, with its capture time", () => {
    const view = viewOf(null);
    expect(specBar({ view, reader: false })).toEqual({ headline: "Spec capturada", capturedAt: view.specs[0]!.updatedAt, primary: "generate", secondary: ["view_terminal"] });
  });

  it("V-05a does not offer Gerar tarefas once a set exists or to a reader", () => {
    expect(specBar({ view: READABLE, reader: false }).primary).toBeNull();
    expect(specBar({ view: viewOf(null), reader: true }).primary).toBeNull();
  });
});
