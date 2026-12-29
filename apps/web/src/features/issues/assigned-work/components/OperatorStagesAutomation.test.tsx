import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { automationApi, automationConfigOf, automationDataOf, automationOf } from "@/test/automation";
import { mountStages, taskSetGet, withSessions } from "@/test/operatorStages";
import { planItemOf, planOf } from "@/test/plan";
import { setOf, taskOf, viewOf } from "@/test/taskSet";
import { approvedDetail, CART_PROJECT } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import type { AutomationData } from "../automationContract";
import { OperatorStages } from "./OperatorStages";

const planGet = vi.mocked(trpc.tasks.plan.get.query);
const automate = () => screen.queryByRole("button", { name: "Automatizar até a PR" });
const banner = () => screen.getByRole("region", { name: "Automação" });

async function mount(data: AutomationData, viewerCanOperate = true) {
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01")])));
  planGet.mockResolvedValue(planOf([planItemOf("a", ["task_01"])]));
  automationApi.get.query.mockResolvedValue(data);
  await mountStages(withSessions([]), viewerCanOperate);
}

async function mountOnOtherMachine() {
  automationApi.get.query.mockResolvedValue(automationDataOf(null));
  taskSetGet.mockResolvedValue(viewOf(setOf([taskOf("01")])));
  const machine = { state: "other" as const, name: "casa", version: 3, transferable: true };
  render(<OperatorStages project={CART_PROJECT} snapshot={snapshotOf({ machine }, approvedDetail())} refresh={async () => undefined} onFailure={() => undefined} />);
  await act(async () => undefined);
}

const openOptions = () => userEvent.click(within(banner()).getByRole("button", { name: "Opções" }));
const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("OperatorStages automation", () => {
  it("V-12j offers the automation on every tab of work that can be automated", async () => {
    await mount(automationDataOf(null));
    expect(automate()).toBeTruthy();
    await userEvent.click(tab(/^Detalhes/));
    expect(automate()).toBeTruthy();
    await userEvent.click(tab(/^Planejamento/));
    expect(automate()).toBeTruthy();
  });

  it.each([
    ["an opened pull request", automationDataOf(null, { eligibility: { available: false, reason: "A PR já está aberta." } }), true],
    ["an active automation", automationDataOf(automationOf()), true],
    ["a paused automation", automationDataOf(automationOf({ state: "paused", pause: { code: "operator", reason: "Pausada por Ana", by: "u1", decideAt: null } })), true],
    ["a reader", automationDataOf(null), false],
    ["pending criteria", automationDataOf(null, { route: "direct", requiresCriteriaApproval: true }), true],
  ])("V-12j does not offer the automation with %s", async (_case, data, operator) => {
    await mount(data, operator);
    expect(automate()).toBeNull();
  });

  it("V-12j offers the automation in direct execution once the criteria are approved", async () => {
    await mount(automationDataOf(null, { route: "direct" }));
    expect(automate()).toBeTruthy();
  });

  it("offers the automation in the stage bar, beside the action of the stage", async () => {
    await mount(automationDataOf(null));
    expect(within(screen.getByRole("region", { name: "Estado e ações da etapa" })).getByRole("button", { name: "Automatizar até a PR" })).toBeTruthy();
  });

  it("keeps the action in sight with the reason while the plan is incomplete and frees it when the plan is saved", async () => {
    const reason = "Distribua todas as tarefas nas sessões do plano. Falta: 01.";
    await mount(automationDataOf(null, { eligibility: { available: false, reason }, requiresPlan: true }));
    planGet.mockResolvedValue({ ...planOf([]), version: 1 });
    expect(automate()?.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText(reason).id).toBe(automate()?.getAttribute("aria-describedby"));
    await userEvent.click(tab(/^Tarefas/));
    await userEvent.click(screen.getByRole("button", { name: "Uma sessão por tarefa" }));
    await userEvent.click(screen.getByRole("button", { name: "Refazer sessões" }));
    expect(screen.getByText("O plano tem mudança não salva. Salve ou descarte no plano antes de automatizar.")).toBeTruthy();
    vi.mocked(trpc.tasks.plan.save.mutate).mockResolvedValue({ version: 9 });
    planGet.mockResolvedValue({ ...planOf([planItemOf("a", ["task_01"])]), version: 9 });
    automationApi.get.query.mockResolvedValue(automationDataOf(null));
    await userEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(automate()?.hasAttribute("disabled")).toBe(false));
  });

  it("V-12j does not offer the automation on another machine", async () => {
    await mountOnOtherMachine();
    expect(automate()).toBeNull();
  });

  it("V-12j shows a reader the banner without actions", async () => {
    await mount(automationDataOf(automationOf({ stage: "review" })), false);
    expect(banner().textContent).toContain("Automação em andamento · Revisão");
    expect(within(banner()).queryByRole("button")).toBeNull();
  });

  it("V-12k disables the confirmation while the plan has an unsaved change", async () => {
    await mount(automationDataOf(null));
    await userEvent.click(tab(/^Tarefas/));
    await userEvent.click(screen.getByRole("button", { name: "Uma sessão por tarefa" }));
    await userEvent.click(screen.getByRole("button", { name: "Refazer sessões" }));
    await userEvent.click(automate()!);
    const dialog = within(screen.getByRole("dialog", { name: "Automatizar até a PR" }));
    expect(dialog.getByRole("status").textContent).toBe("O plano tem mudança não salva. Salve ou descarte no plano antes de automatizar.");
    expect((dialog.getByRole("button", { name: "Ligar automação" }) as HTMLButtonElement).disabled).toBe(true);
    expect(automationApi.start.mutate).not.toHaveBeenCalled();
  });

  it("V-12l locks the started stages while editing and keeps the later ones editable", async () => {
    await mount(automationDataOf(automationOf({ stage: "review", lockedStages: ["execution", "review"], config: automationConfigOf({ roundLimit: 5 }) })));
    await openOptions();
    await userEvent.click(within(banner()).getByRole("button", { name: "Alterar" }));
    const dialog = within(screen.getByRole("dialog", { name: "Alterar a automação" }));
    expect((dialog.getByRole("group", { name: "Revisão" }) as HTMLFieldSetElement).disabled).toBe(true);
    expect((dialog.getByRole("group", { name: "Regressão" }) as HTMLFieldSetElement).disabled).toBe(false);
    expect((dialog.getByLabelText("Máximo de rodadas por etapa") as HTMLInputElement).value).toBe("5");
    await userEvent.click(dialog.getByRole("button", { name: "Salvar alterações" }));
    expect(automationApi.update.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 1, config: automationConfigOf({ roundLimit: 5 }) }));
  });

  it("V-12l cancels only after the confirmation", async () => {
    await mount(automationDataOf(automationOf()));
    expect(within(banner()).queryByRole("button", { name: "Cancelar automação" })).toBeNull();
    await openOptions();
    await userEvent.click(within(banner()).getByRole("button", { name: "Cancelar automação" }));
    expect(automationApi.cancel.mutate).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar automação" }));
    expect(automationApi.cancel.mutate).toHaveBeenCalledWith(expect.objectContaining({ revision: 1 }));
  });

  it("V-12m opens, fills and closes the form with the keyboard, returning the focus", async () => {
    await mount(automationDataOf(null));
    const opener = automate()!;
    opener.focus();
    await userEvent.keyboard("{Enter}");
    const limit = within(screen.getByRole("dialog")).getByLabelText("Máximo de rodadas por etapa");
    limit.focus();
    await userEvent.keyboard("{Delete}7");
    expect((limit as HTMLInputElement).value).toBe("7");
    await userEvent.keyboard("{Escape}");
    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("V-12m returns the focus to the cancel button after closing its confirmation with Escape", async () => {
    await mount(automationDataOf(automationOf()));
    await openOptions();
    const opener = within(banner()).getByRole("button", { name: "Cancelar automação" });
    opener.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Escape}");
    await act(async () => { await new Promise((resolve) => requestAnimationFrame(resolve)); });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(automationApi.cancel.mutate).not.toHaveBeenCalled();
  });
});
