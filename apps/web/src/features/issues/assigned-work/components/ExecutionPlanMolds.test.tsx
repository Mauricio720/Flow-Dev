import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { planItemOf, planOf } from "@/test/plan";
import { listedTask, mountEditor, openChoice, openOptions, removeFromSession, sessionCard, titlesIn, twoSessions } from "@/test/planEditor";

const ALL_TASKS = ["task_01", "task_02", "task_03", "task_04"];
const EMPTY_TEXT = "Sem tarefas. Marque tarefas na lista e use Mover para…, ou arraste-as para cá.";
const headings = () => within(screen.getByRole("list", { name: "Sessões do plano" })).getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);
const addSession = () => userEvent.click(screen.getByRole("button", { name: "Nova sessão" }));

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("ExecutionPlanEditor with sessions as molds", () => {
  it("V-08a creates two empty sessions in Claude Code, Opus and Medium without opening a dialog", async () => {
    await mountEditor(planOf([], { unassigned: ALL_TASKS }));
    await addSession();
    await addSession();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(headings()).toEqual(["Sessão 1", "Sessão 2"]);
    for (const position of [1, 2]) {
      const card = within(sessionCard(position));
      expect(card.getByText(EMPTY_TEXT)).toBeTruthy();
      await openChoice(position);
      expect((card.getByLabelText("Modelo") as HTMLSelectElement).value).toBe("opus");
      expect((card.getByLabelText("Esforço") as HTMLSelectElement).value).toBe("medium");
    }
  });

  it("V-08b has no session selector per task", async () => {
    await mountEditor(planOf([planItemOf("a", ["task_01"])], { unassigned: ["task_02", "task_03", "task_04"] }));
    expect(screen.queryByLabelText(/^Sessão da tarefa/)).toBeNull();
    expect(screen.queryAllByRole("combobox").filter((field) => field.getAttribute("aria-label")?.startsWith("Sessão"))).toEqual([]);
  });

  it("CA-07 has no Adicionar tarefas and no dialog to choose the tasks", async () => {
    await mountEditor();
    await openOptions(1);
    expect(screen.queryByRole("button", { name: /Adicionar tarefas/ })).toBeNull();
  });

  it("V-08d removes tasks keeping the empty session, and removes a whole session", async () => {
    await mountEditor();
    await removeFromSession(2, "Rotas");
    await removeFromSession(2, "Docs");
    expect(within(sessionCard(2)).getByText(EMPTY_TEXT)).toBeTruthy();
    for (const title of ["Rotas", "Docs"]) expect(within(listedTask(title)).getByText("Sem sessão")).toBeTruthy();
    await openOptions(2);
    await userEvent.click(within(sessionCard(2)).getByRole("button", { name: "Remover sessão" }));
    expect(headings()).toEqual(["Sessão 1"]);
  });

  it("V-08e and CA-13 reorders and removes sessions by keyboard and disables the moves past the ends", async () => {
    await mountEditor(twoSessions());
    await openOptions(1);
    await openOptions(2);
    const firstUp = within(sessionCard(1)).getByRole("button", { name: "Subir" }) as HTMLButtonElement;
    const lastDown = within(sessionCard(2)).getByRole("button", { name: "Descer" }) as HTMLButtonElement;
    expect([firstUp.disabled, lastDown.disabled]).toEqual([true, true]);
    within(sessionCard(1)).getByRole("button", { name: "Descer" }).focus();
    await userEvent.keyboard("{Enter}");
    expect([titlesIn(sessionCard(1)), titlesIn(sessionCard(2))]).toEqual([["Rotas", "Docs"], ["Esquema", "Tela"]]);
    expect(screen.getByRole("listitem", { name: "Sessão 1" })).toBeTruthy();
    within(sessionCard(2)).getByRole("button", { name: "Remover sessão" }).focus();
    await userEvent.keyboard("{Enter}");
    expect(headings()).toEqual(["Sessão 1"]);
  });
});
