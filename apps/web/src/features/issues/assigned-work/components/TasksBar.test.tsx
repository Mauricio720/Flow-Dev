import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { planItemOf, planOf } from "@/test/plan";
import { mountTasksTab } from "@/test/tasksTab";
import { setOf, taskOf, viewOf } from "@/test/taskSet";

const save = vi.mocked(trpc.tasks.plan.save.mutate);
const ITEMS = ["a", "b", "c"].map((letter, index) => planItemOf(`00000000-0000-4000-8000-00000000000${index + 1}`, [`task_0${index + 1}`]));
const SET = setOf([taskOf("01"), taskOf("02"), taskOf("03")]);
const bar = () => within(screen.getByRole("region", { name: "Estado e ações da etapa" }));
const planTab = () => screen.getByRole("tab", { name: "Plano de execução" });
const stageTab = (name: RegExp) => screen.getByRole("tab", { name });

beforeEach(() => void vi.useFakeTimers({ shouldAdvanceTime: true }));

describe("Tasks bar with the plan state", () => {
  it("V-02f shows Alterações não salvas and Salvar in the bar after an edit, and saves from there", async () => {
    save.mockResolvedValue(undefined as never);
    await mountTasksTab({ view: viewOf(SET), plan: planOf(ITEMS) });
    expect(bar().queryByRole("button", { name: "Salvar" })).toBeNull();
    await userEvent.selectOptions(within(screen.getByText("Sessão 3").closest("li")!).getByLabelText("Modelo"), "sonnet");
    expect(bar().getByText("Alterações não salvas")).toBeTruthy();
    expect(bar().getByRole("button", { name: "Recarregar o plano" })).toBeTruthy();
    expect(bar().queryByRole("button", { name: "Executar o plano" })).toBeNull();
    expect(within(screen.getByRole("region", { name: "Plano de execução" })).queryByRole("button", { name: "Salvar" })).toBeNull();
    await userEvent.click(bar().getByRole("button", { name: "Salvar" }));
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0]![0].items[2]).toMatchObject({ taskIds: ["task_03"], choice: { model: "sonnet" } });
    await waitFor(() => expect(bar().queryByRole("button", { name: "Salvar" })).toBeNull());
    expect(bar().queryByText("Alterações não salvas")).toBeNull();
  });

  it("V-02g keeps the unsaved change when switching sub-tab and stage", async () => {
    await mountTasksTab({ view: viewOf(SET), plan: planOf(ITEMS) });
    await userEvent.selectOptions(within(screen.getByText("Sessão 3").closest("li")!).getByLabelText("Modelo"), "sonnet");
    await userEvent.click(screen.getByRole("tab", { name: "Tarefas" }));
    expect(bar().getByText("Alterações não salvas")).toBeTruthy();
    await userEvent.click(planTab());
    await userEvent.click(stageTab(/^Spec/));
    expect(bar().getByText("Spec capturada")).toBeTruthy();
    await userEvent.click(stageTab(/^Tarefas/));
    expect(bar().getByText("Alterações não salvas")).toBeTruthy();
    expect((within(screen.getByText("Sessão 3").closest("li")!).getByLabelText("Modelo") as HTMLSelectElement).value).toBe("sonnet");
  });
});
