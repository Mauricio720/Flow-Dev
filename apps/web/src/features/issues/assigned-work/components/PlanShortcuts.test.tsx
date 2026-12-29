import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { planItemOf, planOf } from "@/test/plan";
import { A, mountEditor, sessionCard, titlesIn } from "@/test/planEditor";

const press = (name: string) => userEvent.click(screen.getByRole("button", { name }));
const sessions = () => within(screen.getByRole("list", { name: "Sessões do plano" })).getAllByRole("heading", { level: 3 });
const dirty = () => screen.queryByRole("button", { name: "Salvar" }) !== null;

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("PlanShortcuts", () => {
  it("CA-11 acts at once when there is no session to redo", async () => {
    await mountEditor(planOf([], { unassigned: ["task_01", "task_02", "task_03", "task_04"] }));
    await press("Uma sessão por tarefa");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(sessions()).toHaveLength(4);
  });

  it("CA-11 acts at once when every session was started", async () => {
    await mountEditor(planOf([planItemOf(A, ["task_01"], { started: true, state: "running" })], { unassigned: ["task_02", "task_03", "task_04"] }));
    await press("Todas numa sessão");
    expect(titlesIn(sessionCard(2))).toEqual(["Rotas", "Tela", "Docs"]);
  });

  it("CA-11 asks first, with the number of sessions, and redoes them once confirmed", async () => {
    await mountEditor();
    await press("Todas numa sessão");
    expect(screen.getByRole("alert").textContent).toContain("2 sessões não iniciadas serão refeitas.");
    expect(sessions()).toHaveLength(2);
    await press("Refazer sessões");
    expect(sessions()).toHaveLength(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("CA-11 changes nothing when canceled", async () => {
    await mountEditor();
    await press("Uma sessão por tarefa");
    await press("Cancelar");
    expect(screen.queryByRole("alert")).toBeNull();
    expect([sessions().length, dirty()]).toEqual([2, false]);
  });
});
