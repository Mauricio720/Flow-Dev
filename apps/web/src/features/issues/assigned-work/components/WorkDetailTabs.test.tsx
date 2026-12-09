import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { allTabNames, openDetails, selectedTab } from "@/test/operatorStages";
import { CART_PROJECT, P, T, planningOf, publishedDetail, summaryOf } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import { PERSONAL, WORK, WORK_ID, workAccountsOf } from "@/test/workAccounts";
import type { TaskDetail } from "../contract";
import { WorkDetail } from "./WorkDetail";
import { NOT_STARTED_NOTE, NOT_STARTED_TITLE } from "../workCopy";

const getAccounts = vi.mocked(trpc.tasks.workAccounts.get.query);
const setAccount = vi.mocked(trpc.tasks.workAccounts.set.mutate);
const previewDeletion = vi.mocked(trpc.issueDeletion.preview.query);
const DETAILS_TAB_NAME = "DetalhesFonte, permissões e contas";
const SOURCE = { snapshotId: "s1", revision: 1, origin: "external", contentHash: "abcdef0123456789", issueNumber: 41, issueUrl: "https://github.com/acme/cart/issues/41" };
const AWAITING = (): TaskDetail => ({ ...publishedDetail(), publication: null, currentRevision: null, task: summaryOf({ status: "published", authorUserId: null as never, authorName: null }), planning: planningOf({ status: "awaiting", source: SOURCE, eligibility: { canStart: true, reason: null } } as never) });

function renderWork(view = {}, detail = AWAITING()) {
  return render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "ready", snapshot: snapshotOf(view, detail) } }} />);
}

describe("WorkDetail header and Detalhes tab", () => {
  beforeEach(() => {
    previewDeletion.mockResolvedValue({ target: { kind: "task", projectId: P, taskId: T }, title: "Issue", repository: "acme/cart", issueNumber: 41, destinations: ["flow_dev"], canDelete: true, fingerprint: "a".repeat(64), deleteReason: null } as never);
  });

  it("V-09c keeps only the back link, #N, the title and the claim badge above the tabs", () => {
    renderWork();
    expect(screen.getByRole("link", { name: "Voltar para Trabalho atribuído" })).toBeDefined();
    expect(screen.getByText("#41")).toBeDefined();
    expect(screen.getByRole("heading", { level: 1, name: "Corrigir total do carrinho" })).toBeDefined();
    expect(screen.getByText("Reivindicada · você")).toBeDefined();
    expect(screen.queryByRole("region", { name: "Reivindicação e permissões" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Fonte analisada" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Contas deste trabalho" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir issue" })).toBeNull();
    expect(allTabNames().at(-1)).toBe(DETAILS_TAB_NAME);
  });

  it("V-09d shows the source, the claim, the accounts and the deletion in Detalhes and saves a chosen account", async () => {
    getAccounts.mockResolvedValue(workAccountsOf({ options: { claude: [PERSONAL, WORK], codex: [] }, version: 2 }));
    setAccount.mockResolvedValue({ provider: "claude", accountId: WORK_ID, label: "Trabalho", status: "logged_out" });
    renderWork();
    await openDetails();
    const source = screen.getByRole("region", { name: "Fonte analisada" });
    expect(within(source).getByText(/Issue do GitHub · revisão 1/)).toBeDefined();
    expect(within(source).getByText("Hash abcdef01")).toBeDefined();
    expect(within(source).getByRole("link", { name: /Abrir #41 no GitHub/ }).getAttribute("href")).toBe("https://github.com/acme/cart/issues/41");
    expect(screen.getByRole("region", { name: "Reivindicação e permissões" })).toBeDefined();
    expect(await screen.findByRole("heading", { name: "Contas deste trabalho" })).toBeDefined();
    expect(await screen.findByRole("button", { name: "Excluir issue" })).toBeDefined();
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Conta do Claude Code" }), "Trabalho · Deslogada");
    expect(setAccount).toHaveBeenCalledWith({ taskId: T, provider: "claude", accountId: WORK_ID, version: 2 });
  });

  it("V-09e lists only Planejamento and Detalhes for a work with one stage and opens on Planejamento", () => {
    renderWork();
    expect(allTabNames()).toEqual(["PlanejamentoAguardando você", DETAILS_TAB_NAME]);
    expect(selectedTab()).toBe("PlanejamentoAguardando você");
  });

  it("keeps Detalhes reachable, alone, when the work has no planning to follow", () => {
    renderWork({}, publishedDetail());
    expect(allTabNames()).toEqual([DETAILS_TAB_NAME]);
  });

  it("B-01 says in the Detalhes bar that a work without planning has not started", () => {
    renderWork({}, publishedDetail());
    const bar = screen.getByRole("region", { name: "Estado e ações da etapa" });
    expect(within(bar).getByText(NOT_STARTED_TITLE)).toBeDefined();
    expect(within(bar).getByText(NOT_STARTED_NOTE)).toBeDefined();
  });

  it("V-09f puts the changed-source warning in one paragraph between the header and the tab list", () => {
    renderWork({ sourceChanged: true });
    const warning = screen.getByRole("alert");
    expect(warning.tagName).toBe("P");
    expect(warning.textContent).toContain("O texto da Issue mudou no GitHub");
    expect(within(warning).queryByRole("heading")).toBeNull();
    const before = screen.getByRole("heading", { level: 1 }).compareDocumentPosition(warning);
    const after = warning.compareDocumentPosition(screen.getByRole("tablist", { name: "Etapas do trabalho" }));
    expect(before & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(after & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("V-09g shows the access notice without any tab list when the load failed", () => {
    const failure = { code: "PRECONDITION_FAILED", reason: "repository_authorization_needed" };
    render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "failed", failure } }} />);
    expect(screen.getByRole("button", { name: "Autorizar repositórios no GitHub" })).toBeDefined();
    expect(screen.queryByRole("tablist")).toBeNull();
  });
});
