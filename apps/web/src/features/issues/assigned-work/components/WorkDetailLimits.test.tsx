import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { openDetails, selectedTab } from "@/test/operatorStages";
import { CART_PROJECT, T, reviewDetail } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import { PERSONAL, WORK, chosen, defaultChoice, workAccountsOf, workLimitsOf } from "@/test/workAccounts";
import { WorkDetail } from "./WorkDetail";

const get = vi.mocked(trpc.tasks.workAccounts.get.query);
const limits = vi.mocked(trpc.tasks.workAccounts.limits.query);
const STRIP = { name: "Limites das contas em uso" };
const OPTIONS = { claude: [PERSONAL, WORK], codex: [] };

async function mount(viewerCanOperate = true) {
  render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "ready", snapshot: snapshotOf({ viewerCanOperate }, reviewDetail()) } }} />);
  await act(async () => undefined);
}

beforeEach(() => {
  get.mockResolvedValue(workAccountsOf({ choices: [chosen(PERSONAL), defaultChoice("codex")], options: OPTIONS, version: 1 }));
  limits.mockResolvedValue(workLimitsOf());
});

describe("account limits in the work screen", () => {
  it("CA-01 keeps the strip above the tabs on every tab", async () => {
    await mount();
    expect(screen.getByTestId("stage-fixed-area").contains(await screen.findByRole("region", STRIP))).toBe(true);
    await openDetails();
    expect(within(screen.getByRole("region", STRIP)).getByText("Claude Code · Pessoal:")).toBeDefined();
  });

  it("CA-06 shows no strip to a reader", async () => {
    await mount(false);
    expect(screen.queryByRole("region", STRIP)).toBeNull();
    expect(limits).not.toHaveBeenCalled();
  });

  it("CA-02 opens by keyboard and takes the focus to the account choice in Detalhes, again after leaving it", async () => {
    await mount();
    within(await screen.findByRole("region", STRIP)).getByRole("button", { name: "Ver limites" }).focus();
    await userEvent.keyboard("{Enter}");
    const change = screen.getByRole("button", { name: "Trocar conta do Claude Code" });
    await userEvent.click(change);
    expect(selectedTab()).toMatch(/^Detalhes/);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Conta do Claude Code" })));
    await userEvent.click(screen.getByRole("tab", { name: /^Planejamento/ }));
    await userEvent.click(change);
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Conta do Claude Code" })));
  });

  it("CA-04 updates the strip after the account of the work changes", async () => {
    vi.mocked(trpc.tasks.workAccounts.set.mutate).mockResolvedValue(chosen(WORK));
    await mount();
    await openDetails();
    get.mockResolvedValue(workAccountsOf({ choices: [chosen(WORK), defaultChoice("codex")], options: OPTIONS, version: 2 }));
    limits.mockResolvedValue(workLimitsOf({ claude: { state: "needs_login" } }));
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Conta do Claude Code" }), "Trabalho · Deslogada");
    const strip = within(screen.getByRole("region", STRIP));
    expect(await strip.findByText("Claude Code · Trabalho:")).toBeDefined();
    expect(await strip.findByText(/Faça login para ver os limites/)).toBeDefined();
  });
});
