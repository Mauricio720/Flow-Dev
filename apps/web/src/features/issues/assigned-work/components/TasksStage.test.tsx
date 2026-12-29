import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { EXPERIENCE_TEXT, documentApi, openedRefs, readyView, serveDocument } from "@/test/documentReading";
import { artifactOf, detailWith, sessionOf } from "@/test/execution";
import { planOf } from "@/test/plan";
import { taskBox } from "@/test/planEditor";
import { P, T } from "@/test/tasks";
import { mountTasksTab } from "@/test/tasksTab";
import { FOLDER, MANIFEST_ID, setOf, taskOf, viewOf } from "@/test/taskSet";
import { TasksStage } from "./TasksStage";

const get = vi.mocked(trpc.tasks.taskSet.get.query);
const SCOPE = { projectId: P, taskId: T };
const POLL_MS = 5_000;

async function mount(patch: Partial<Parameters<typeof TasksStage>[0]> = {}, detail = detailWith([])) {
  const view = render(<TasksStage scope={SCOPE} detail={detail} {...patch} />);
  await act(async () => undefined);
  return view;
}

beforeEach(() => {
  vi.useFakeTimers();
});

describe("TasksStage", () => {
  it("V-40a shows no task list and no error with a spec and no set", async () => {
    get.mockResolvedValue(viewOf(null));
    await mount();
    expect(screen.queryByRole("list", { name: "Tarefas" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows the guidance for the empty list, and the generating variant while the agent runs", async () => {
    get.mockResolvedValue(viewOf(null));
    const idle = await mount();
    expect(screen.getByText("As tarefas aparecem aqui")).toBeTruthy();
    idle.unmount();
    await mount({}, { ...detailWith([]), execution: { sessions: [sessionOf({ purpose: "generate_tasks", status: "running" })], artifacts: [] } });
    expect(screen.getByText("Gerando as tarefas…")).toBeTruthy();
  });

  it("V-40b lists the tasks in manifest order with their text and the dependencies as numbers", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01", { title: "Esquema e DAO" }), taskOf("02", { dependsOn: ["task_01"], status: "in_progress", miniDone: 1, miniTotal: 4 }), taskOf("03")])));
    await mount();
    const items = within(screen.getByRole("list", { name: "Tarefas" })).getAllByRole("listitem");
    expect(items.map((item) => within(item).getByRole("button").getAttribute("aria-label"))).toEqual([
      "01 — Esquema e DAO · backend · medium · depende de — · 0/3 · Pendente",
      "02 — Tarefa 02 · backend · medium · depende de 01 · 1/4 · Em andamento",
      "03 — Tarefa 03 · backend · medium · depende de — · 0/3 · Pendente",
    ]);
  });

  it("V-40c shows the reason as a status, lists the folder files as artifacts and shows no task list", async () => {
    get.mockResolvedValue(viewOf(setOf([], { problem: "o grafo de tarefas está ausente" })));
    const detail = detailWith([], [artifactOf({ id: "a2", path: `${FOLDER}/_tasks.md`, skill: "spec-to-tasks" }), artifactOf({ id: "a3", path: "docs/specs/outra/spec.md" })]);
    await mount({}, detail);
    expect(screen.getByRole("status").textContent).toBe("Não foi possível ler o _tasks.md: o grafo de tarefas está ausente.");
    expect(screen.getByRole("button", { name: /docs\/specs\/login\/_tasks\.md/ })).toBeTruthy();
    expect(screen.queryByText(/docs\/specs\/outra\/spec\.md/)).toBeNull();
    expect(screen.queryByRole("list", { name: "Tarefas" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Visão geral" })).toBeNull();
  });

  it("V-40d shows a task without a file as unknown, without a button to open it", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01"), taskOf("03", { artifactId: null, path: null, title: null, type: null, complexity: null, status: "unknown", miniTotal: 0 })])));
    await mount();
    const row = screen.getByText(/Arquivo da tarefa não capturado/);
    expect(row.closest("li")!.textContent).toContain("Desconhecido");
    expect(within(row.closest("li")!).queryByRole("button")).toBeNull();
    expect(screen.getAllByRole("button").filter((button) => button.textContent?.startsWith("0"))).toHaveLength(1);
  });

  it("V-40e warns, as a status, about another set of tasks in another folder", async () => {
    get.mockResolvedValue(viewOf(setOf([taskOf("01")], { otherFolders: ["docs/specs/old"] })));
    await mount();
    expect(screen.getByRole("status").textContent).toBe("Há outro conjunto de tarefas em docs/specs/old.");
  });

  it("V-40g reads again every 5 seconds and shows the new status without reloading, and stops after unmount", async () => {
    get.mockResolvedValueOnce(viewOf(setOf([taskOf("01")])));
    const { unmount } = await mount();
    expect(screen.getByRole("button", { name: /01 — Tarefa 01 .* Pendente/ })).toBeTruthy();
    get.mockResolvedValue(viewOf(setOf([taskOf("01", { status: "completed", miniDone: 3 })])));
    await act(async () => void vi.advanceTimersByTime(POLL_MS));
    expect(screen.getByRole("button", { name: /01 — Tarefa 01 .* 3\/3 · Concluída/ })).toBeTruthy();
    unmount();
    const calls = get.mock.calls.length;
    await act(async () => void vi.advanceTimersByTime(POLL_MS * 3));
    expect(get).toHaveBeenCalledTimes(calls);
  });

  it("keeps showing the last tasks and warns when a new read fails", async () => {
    get.mockResolvedValueOnce(viewOf(setOf([taskOf("01")])));
    await mount();
    get.mockRejectedValue(new Error("falhou"));
    await act(async () => void vi.advanceTimersByTime(POLL_MS));
    expect(screen.getByRole("alert").textContent).toBe("Não foi possível carregar as tarefas agora. Tentaremos de novo.");
    expect(screen.getByRole("button", { name: /01 — Tarefa 01/ })).toBeTruthy();
  });

  it("CA-05 and CA-12 open the experience of the set and of a task, with the plan notice and the list in view", async () => {
    const one = taskOf("01");
    get.mockResolvedValue(viewOf(setOf([one])));
    vi.mocked(trpc.tasks.artifacts.list.query).mockResolvedValue([]);
    vi.mocked(trpc.tasks.artifacts.get.query).mockResolvedValue({ path: `${FOLDER}/_tasks.md`, version: 1, skill: "spec-to-tasks", sessionId: null, capturedAt: "2026-11-23T10:00:00.000Z", content: "# Tarefas" });
    serveDocument(readyView());
    await mount();
    expect(openedRefs()).toEqual([]);
    const open = async (name: string | RegExp) => {
      fireEvent.click(screen.getByRole("button", { name }));
      await act(async () => undefined);
      expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
      expect(screen.getByRole("note").textContent).toContain("A situação atual está na lista de tarefas.");
      expect(screen.getByRole("list", { name: "Tarefas" })).toBeTruthy();
    };
    const close = () => fireEvent.click(screen.getByRole("button", { name: "Fechar o artefato" }));
    await open("Visão geral");
    expect(screen.getByRole("dialog", { name: "Visão geral" })).toBeTruthy();
    close();
    await open(/^01 — Tarefa 01/);
    expect(openedRefs()).toEqual([`work-document tasks:${T}`, `work-document task:${T}:${one.artifactId}`]);
    expect(trpc.tasks.artifacts.get.query).toHaveBeenCalledWith({ ...SCOPE, artifactId: MANIFEST_ID });
    close();
    expect(screen.queryByText(EXPERIENCE_TEXT)).toBeNull();
  });

  it("CA-09 opens the task over the page, closes with Escape and gives the focus back, keeping the marks", async () => {
    vi.mocked(trpc.tasks.artifacts.list.query).mockResolvedValue([]);
    vi.mocked(trpc.tasks.artifacts.get.query).mockResolvedValue({ path: `${FOLDER}/task_01.md`, version: 1, skill: "spec-to-tasks", sessionId: null, capturedAt: "2026-11-23T10:00:00.000Z", content: "Texto guardado" });
    vi.useRealTimers();
    await mountTasksTab({ view: viewOf(setOf([taskOf("01"), taskOf("02")])), plan: planOf([], { unassigned: ["task_01", "task_02"] }) });
    await userEvent.click(taskBox("02"));
    const row = screen.getByRole("button", { name: /^01 — Tarefa 01/ });
    await userEvent.click(row);
    const dialog = await screen.findByRole("dialog", { name: "01 — Tarefa 01" });
    expect(document.activeElement).toBe(within(dialog).getByRole("heading", { name: "01 — Tarefa 01" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(row));
    expect(taskBox("02").checked).toBe(true);
  });

  describe("with an unreadable set", () => {
    const TASK_PATH = `${FOLDER}/task_01.md`;
    const TASK_ID = taskOf("01").artifactId!;
    const broken = (patch = {}) => viewOf(setOf([], { problem: "o grafo de tarefas está ausente", ...patch }));
    const detailOf = (path: string, id = TASK_ID) => detailWith([], [artifactOf({ id, path, skill: "spec-to-tasks" })]);
    const openFile = async (path: string) => {
      fireEvent.click(screen.getByRole("button", { name: (name) => name.startsWith(path) }));
      await act(async () => undefined);
    };
    const mode = () => screen.queryByRole("tab", { selected: true })?.textContent;

    beforeEach(() => {
      vi.mocked(trpc.tasks.artifacts.list.query).mockResolvedValue([]);
      vi.mocked(trpc.tasks.artifacts.get.query).mockResolvedValue({ path: TASK_PATH, version: 1, skill: "spec-to-tasks", sessionId: null, capturedAt: "2026-11-23T10:00:00.000Z", content: "Texto guardado" });
    });

    it("CA-07 and CA-12 asks for the experience of an opened task and offers the modes", async () => {
      get.mockResolvedValue(broken());
      await mount({}, detailOf(TASK_PATH));
      expect(openedRefs()).toEqual([]);
      await openFile(TASK_PATH);
      expect(mode()).toBe("Texto");
      expect(screen.getByText("Texto guardado")).toBeTruthy();
      expect(documentApi.ensure.mutate).toHaveBeenCalledExactlyOnceWith({ projectId: P, sourceType: "work-document", ref: `task:${T}:${TASK_ID}` });
      fireEvent.click(screen.getByRole("button", { name: "Fechar o artefato" }));
      expect(screen.queryByText("Texto guardado")).toBeNull();
    });

    it("CA-12 opens a ready task in the experience and points to the text for the current state", async () => {
      get.mockResolvedValue(broken());
      serveDocument(readyView());
      await mount({}, detailOf(TASK_PATH));
      await openFile(TASK_PATH);
      expect(mode()).toBe("Experiência");
      expect(screen.getByText(EXPERIENCE_TEXT)).toBeTruthy();
      expect(screen.getByRole("note").textContent).toBe("Esta experiência explica o plano. A situação atual está em Texto.");
    });

    it.each(["_tasks.md", "spec.md", "reviews/review-001.md", "task_1.md", "task_001.md", "old_task_01.md"])("keeps %s only in text, without asking for an experience", async (file) => {
      get.mockResolvedValue(broken());
      await mount({}, detailOf(`${FOLDER}/${file}`, file === "_tasks.md" ? MANIFEST_ID : TASK_ID));
      await openFile(`${FOLDER}/${file}`);
      expect(screen.getByText("Texto guardado")).toBeTruthy();
      expect(screen.queryByRole("tab")).toBeNull();
      expect(openedRefs()).toEqual([]);
      expect(documentApi.ensure.mutate).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Fechar o artefato" })).toBeTruthy();
    });

    it("CA-12 keeps the chosen mode when the set becomes readable again", async () => {
      get.mockResolvedValue(broken());
      serveDocument(readyView());
      await mount({}, detailOf(TASK_PATH));
      await openFile(TASK_PATH);
      fireEvent.click(screen.getByRole("tab", { name: "Texto" }));
      get.mockResolvedValue(viewOf(setOf([taskOf("01")], { manifestVersion: 2 })));
      await act(async () => void vi.advanceTimersByTime(POLL_MS));
      expect(screen.getByRole("list", { name: "Tarefas" })).toBeTruthy();
      expect(mode()).toBe("Texto");
      expect(screen.getByText("Texto guardado")).toBeTruthy();
    });

    it("keeps another file only in text when the set becomes readable again", async () => {
      get.mockResolvedValue(broken());
      await mount({}, detailOf(`${FOLDER}/spec.md`));
      await openFile(`${FOLDER}/spec.md`);
      get.mockResolvedValue(viewOf(setOf([taskOf("02")])));
      await act(async () => void vi.advanceTimersByTime(POLL_MS));
      expect(screen.getByText("Texto guardado")).toBeTruthy();
      expect(openedRefs()).toEqual([]);
    });
  });
});
