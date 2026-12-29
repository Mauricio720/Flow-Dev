import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { planItemOf, planOf } from "@/test/plan";
import { A, B, OPUS_MAX_INPUT, SCOPE, listedTask, mountEditor, moveButton, moveTo, sessionCard, taskBox, titlesIn, twoSessions } from "@/test/planEditor";

const save = vi.mocked(trpc.tasks.plan.save.mutate);
const moveBar = () => within(screen.getByRole("group", { name: "Mover tarefas" }));
const destinations = () => screen.getAllByRole("menuitem").map((item) => item.textContent);
const startedAndOpen = () => planOf([planItemOf(A, ["task_01"], { started: true, state: "running" }), planItemOf(B, ["task_02"])], { unassigned: ["task_03", "task_04"] });

async function tabUntil(target: HTMLElement) {
  for (let presses = 0; presses < 40 && document.activeElement !== target; presses += 1) await userEvent.tab();
  expect(document.activeElement).toBe(target);
}

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("moving the marked tasks", () => {
  it("CA-05 moves three tasks at once, clears the marks, says the result and sends it only when saved", async () => {
    await mountEditor(planOf([planItemOf(A, ["task_01"]), planItemOf(B, [])], { unassigned: ["task_02", "task_03", "task_04"] }));
    expect(moveButton().disabled).toBe(true);
    await moveTo(["02", "03", "04"], /^Sessão 2/);
    expect([titlesIn(sessionCard(1)), titlesIn(sessionCard(2))]).toEqual([["Esquema"], ["Rotas", "Tela", "Docs"]]);
    expect(["02", "03", "04"].map((number) => taskBox(number).checked)).toEqual([false, false, false]);
    expect(moveBar().getByRole("status").textContent).toBe("3 tarefas movidas para a Sessão 2.");
    expect(save).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    expect(save).toHaveBeenCalledWith({ ...SCOPE, version: 3, items: [{ id: A, taskIds: ["task_01"], choice: OPUS_MAX_INPUT, after: [] }, { id: B, taskIds: ["task_02", "task_03", "task_04"], choice: OPUS_MAX_INPUT, after: [] }] });
  });

  it("CA-05 makes one new session at the end with every marked task, and takes tasks out of their sessions", async () => {
    await mountEditor();
    await moveTo(["03", "04"], /^Nova sessão$/);
    expect(titlesIn(sessionCard(3))).toEqual(["Tela", "Docs"]);
    expect(moveBar().getByRole("status").textContent).toBe("2 tarefas movidas para a Sessão 3.");
    await moveTo(["01"], /^Sem sessão$/);
    expect(titlesIn(sessionCard(1))).toEqual([]);
    expect(within(listedTask("Esquema")).getByText("Sem sessão")).toBeTruthy();
    expect(moveBar().getByRole("status").textContent).toBe("1 tarefa ficou sem sessão.");
  });

  it("CA-05 marks and unmarks every task from the bar", async () => {
    await mountEditor();
    await userEvent.click(moveBar().getByRole("checkbox", { name: "Selecionar todas" }));
    expect(moveBar().getByRole("status").textContent).toBe("4 selecionadas");
    await userEvent.click(moveBar().getByRole("checkbox", { name: "Selecionar todas" }));
    expect(moveButton().disabled).toBe(true);
  });

  it("CA-13 marks and moves with the keyboard only, and keeps the focus in the bar", async () => {
    await mountEditor();
    await tabUntil(taskBox("03"));
    await userEvent.keyboard(" ");
    await tabUntil(moveButton());
    await userEvent.keyboard("{Enter}");
    await screen.findByRole("menu");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(titlesIn(sessionCard(2))).toEqual(["Rotas", "Tela", "Docs"]);
    await waitFor(() => expect(document.activeElement).toBe(moveBar().getByRole("checkbox", { name: "Selecionar todas" })));
  });

  it("CA-13 closes the menu with Escape without moving anything", async () => {
    await mountEditor();
    await userEvent.click(taskBox("03"));
    await userEvent.click(moveButton());
    await screen.findByRole("menu");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(taskBox("03").checked).toBe(true);
    expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull();
  });

  it("CA-08 locks the tasks of a started session and does not offer it as a destination", async () => {
    await mountEditor(startedAndOpen());
    expect(taskBox("01").disabled).toBe(true);
    expect(listedTask("Esquema").getAttribute("draggable")).toBe("false");
    expect(within(listedTask("Esquema")).getByText("Sessão 1 · iniciada")).toBeTruthy();
    await userEvent.click(taskBox("03"));
    await userEvent.click(moveButton());
    await screen.findByRole("menu");
    expect(destinations()).toEqual(["Sessão 21 tarefa", "Nova sessão", "Sem sessão"]);
  });

  it("CA-15 offers no mark and no move to who only reads or cannot edit", async () => {
    await mountEditor(twoSessions(), true);
    expect(screen.queryAllByRole("checkbox")).toEqual([]);
    expect(screen.queryByRole("group", { name: "Mover tarefas" })).toBeNull();
  });
});
