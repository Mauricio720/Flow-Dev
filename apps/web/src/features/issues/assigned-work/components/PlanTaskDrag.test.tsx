import { createEvent, fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { planItemOf, planOf } from "@/test/plan";
import { A, B, dragOnto, listedTask, mountEditor, sessionCard, startDrag, taskBox, taskPanel, taskRow, titlesIn } from "@/test/planEditor";

const leaveTo = (target: HTMLElement, relatedTarget: Element | null) => {
  const event = createEvent.dragLeave(target);
  Object.defineProperty(event, "relatedTarget", { value: relatedTarget });
  fireEvent(target, event);
};
const newSession = () => screen.getByRole("button", { name: "Nova sessão" }).parentElement!;
const highlighted = () => document.querySelectorAll("[data-drop-over]");
const oneAndEmpty = () => planOf([planItemOf(A, ["task_01"]), planItemOf(B, [])], { unassigned: ["task_02", "task_03", "task_04"] });
const mark = async (...numbers: string[]) => {
  for (const number of numbers) await userEvent.click(taskBox(number));
};

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("dragging tasks", () => {
  it("CA-06 takes every marked task when one of them is dragged", async () => {
    await mountEditor(oneAndEmpty());
    await mark("02", "03", "04");
    dragOnto(listedTask("Tela"), sessionCard(2));
    expect(titlesIn(sessionCard(2))).toEqual(["Rotas", "Tela", "Docs"]);
    expect(taskBox("02").checked).toBe(false);
  });

  it("CA-06 takes only the dragged task when it is not marked", async () => {
    await mountEditor(oneAndEmpty());
    await mark("02", "03");
    dragOnto(listedTask("Docs"), sessionCard(2));
    expect(titlesIn(sessionCard(2))).toEqual(["Docs"]);
  });

  it("CA-06 makes a session with the tasks dropped on Nova sessão, and takes them out when dropped on the list", async () => {
    await mountEditor(oneAndEmpty());
    await mark("02", "03");
    dragOnto(listedTask("Rotas"), newSession());
    expect(titlesIn(sessionCard(3))).toEqual(["Rotas", "Tela"]);
    dragOnto(taskRow(sessionCard(3), "Rotas"), taskPanel());
    expect(titlesIn(sessionCard(3))).toEqual(["Tela"]);
  });

  it("CA-06 highlights the target while the task is over it and clears it on leave, drop and cancel", async () => {
    await mountEditor(oneAndEmpty());
    const row = listedTask("Rotas");
    const drag = startDrag(row);
    fireEvent.dragOver(sessionCard(2), drag);
    expect([...highlighted()]).toEqual([sessionCard(2)]);
    leaveTo(sessionCard(2), sessionCard(2).querySelector("h3"));
    expect(highlighted()).toHaveLength(1);
    leaveTo(sessionCard(2), document.body);
    expect(highlighted()).toHaveLength(0);
    fireEvent.dragOver(newSession(), drag);
    fireEvent.dragEnd(row, drag);
    expect(highlighted()).toHaveLength(0);
    fireEvent.dragOver(sessionCard(2), drag);
    fireEvent.drop(sessionCard(2), drag);
    expect(highlighted()).toHaveLength(0);
  });

  it("CA-06 does not offer the list as a target for a task that is already there", async () => {
    await mountEditor(oneAndEmpty());
    fireEvent.dragOver(taskPanel(), startDrag(listedTask("Rotas")));
    expect(highlighted()).toHaveLength(0);
  });

  it("CA-08 does not accept a task on a started session", async () => {
    await mountEditor(planOf([planItemOf(A, ["task_01"], { started: true, state: "running" })], { unassigned: ["task_02", "task_03", "task_04"] }));
    dragOnto(listedTask("Rotas"), sessionCard(1));
    expect(titlesIn(sessionCard(1))).toEqual(["Esquema"]);
  });

  it("reorders the sessions by dragging a card onto another", async () => {
    await mountEditor(oneAndEmpty());
    dragOnto(sessionCard(2), sessionCard(1));
    expect(titlesIn(sessionCard(2))).toEqual(["Esquema"]);
  });
});
