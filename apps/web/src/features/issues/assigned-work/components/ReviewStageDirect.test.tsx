import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { SONNET_HIGH, cycleOf, findingOf, reviewContentOf, reviewOf, roundOf } from "@/test/review";
import { mount, openSubTab } from "@/test/reviewStage";
import { CRITERIA_PATH, timelineOf } from "@/test/session";
import { taskApi } from "@/test/taskApi";
import { planningOf } from "@/test/tasks";
import { OPUS_MAX } from "@/test/terminal";

const reviewApi = taskApi.review;
const CRITERIA = { path: CRITERIA_PATH, approvedBy: "Ana", approvedAt: "2026-11-27T14:10:00.000Z" };
const NO_TASKS = { total: 0, completed: 0 };
const CONFIRM_TEXT = "Não há critérios aprovados. A revisão confere só a Issue e as regras do projeto, e o relatório sai marcado como sem critérios. Revisar mesmo assim?";
const START = { name: "Iniciar revisão" };
const ANYWAY = { name: "Revisar mesmo assim" };

const openStartDialog = async () => {
  await userEvent.click(await screen.findByRole("button", START));
  return screen.getByRole("dialog", { name: "Iniciar revisão" });
};
const valueOf = (element: HTMLElement) => (element as HTMLSelectElement).value;

beforeEach(() => {
  reviewApi.get.query.mockReset();
  taskApi.session.timeline.query.mockReset().mockResolvedValue(timelineOf());
});

describe("ReviewStage on a direct work with approved criteria", () => {
  it("V-12i says what it reviews against, keeps the remembered choices and starts without the criteria flag", async () => {
    reviewApi.get.query.mockResolvedValue(reviewOf(null, { basis: "criteria", criteria: CRITERIA, tasks: NO_TASKS, defaults: { reviewer: OPUS_MAX, fixes: { default: SONNET_HIGH, byType: [] } } }));
    reviewApi.start.mutate.mockResolvedValue(cycleOf({ basis: "criteria" }));
    mount([]);
    expect(await screen.findByText(`Revisa contra: Issue #41 e critérios em ${CRITERIA_PATH}`)).toBeTruthy();
    const dialog = await openStartDialog();
    expect(within(dialog).getAllByLabelText("Modelo").map(valueOf)).toEqual(["opus", "sonnet"]);
    expect(within(dialog).getAllByLabelText("Esforço").map(valueOf)).toEqual(["max", "high"]);
    expect(within(dialog).queryByText(/tarefas/)).toBeNull();
    expect(within(dialog).queryByRole("button", ANYWAY)).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", START));
    expect(reviewApi.start.mutate).toHaveBeenCalledWith(expect.not.objectContaining({ withoutCriteria: expect.anything() }));
    expect(reviewApi.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ reviewer: OPUS_MAX, fixes: { default: SONNET_HIGH, byType: [] }, partial: false }));
  });

  it("V-12i keeps showing an earlier cycle opened without criteria as reviewed without criteria", async () => {
    reviewApi.get.query.mockResolvedValue(reviewOf(cycleOf({ state: "approved", basis: "issue" }), { basis: "issue", criteria: CRITERIA, tasks: NO_TASKS }));
    mount([]);
    expect(await screen.findByText("Revisa contra: Issue #41, sem critérios")).toBeTruthy();
  });

  it("V-12i uses the external Issue number and the criteria path captured by the cycle", async () => {
    const cycle = cycleOf({ basis: "criteria", criteriaPath: "docs/specs/ciclo-antigo/criterios.md" });
    reviewApi.get.query.mockResolvedValue(reviewOf(cycle, { basis: "criteria", criteria: CRITERIA, tasks: NO_TASKS }));
    mount([], false, { publication: null, planning: planningOf({ source: { issueNumber: 42 } as never }) });
    expect(await screen.findByText("Revisa contra: Issue #42 e critérios em docs/specs/ciclo-antigo/criterios.md")).toBeTruthy();
  });
});

describe("ReviewStage rounds on a direct work", () => {
  it("CA-10 shows the round list and the summary of the open round", async () => {
    reviewApi.get.query.mockResolvedValue(reviewOf(cycleOf({ state: "approved", basis: "criteria", criteriaPath: CRITERIA_PATH, rounds: [roundOf(1, { verdict: "approved" })] }), { basis: "criteria", criteria: CRITERIA, tasks: NO_TASKS }));
    reviewApi.content.query.mockReset().mockResolvedValue(reviewContentOf({ findings: [findingOf("M-1", "minor")] }));
    mount([]);
    await openSubTab("Rodadas");
    const round = await screen.findByRole("article", { name: "Rodada da revisão" });
    expect(await within(round).findByText("Menor 1")).toBeTruthy();
    expect(within(round).getByText("Ver relatório completo")).toBeTruthy();
  });
});

describe("ReviewStage on a direct work without approved criteria", () => {
  beforeEach(() => reviewApi.get.query.mockResolvedValue(reviewOf(null, { basis: null, criteria: null, tasks: NO_TASKS })));

  it("V-12j warns, disables the normal start and starts without criteria only after the exact confirmation", async () => {
    reviewApi.start.mutate.mockResolvedValue(cycleOf({ basis: "issue" }));
    mount([]);
    const dialog = await openStartDialog();
    expect(within(dialog).getByText("Sem critérios aprovados neste trabalho.")).toBeTruthy();
    expect((within(dialog).getByRole("button", START) as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(within(dialog).getByRole("button", ANYWAY));
    await userEvent.click(within(screen.getByRole("dialog", { name: CONFIRM_TEXT })).getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("dialog", { name: CONFIRM_TEXT })).toBeNull();
    expect(reviewApi.start.mutate).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole("button", ANYWAY));
    await userEvent.click(within(screen.getByRole("dialog", { name: CONFIRM_TEXT })).getByRole("button", ANYWAY));
    expect(reviewApi.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ withoutCriteria: true, partial: false, allowOpenSessions: false }));
  });

  it("V-12j shows a reader no start action and no confirmation", async () => {
    mount([], true);
    expect(await screen.findByText("A revisão ainda não começou.")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toEqual([]);
  });
});
