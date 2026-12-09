import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { CART_PROJECT, P, T, planningOf, publishedDetail, summaryOf } from "@/test/tasks";
import { openDetails } from "@/test/operatorStages";
import { snapshotOf, viewOf } from "@/test/work";
import type { TaskDetail, WorkDetailLoad } from "../contract";
import { WorkDetail } from "./WorkDetail";

const byTask = vi.mocked(trpc.assignedIssues.byTask.query);
const byId = vi.mocked(trpc.tasks.byId.query);
const SOURCE = { snapshotId: "s1", revision: 1, origin: "external", contentHash: "abcdef0123456789", issueNumber: 41, issueUrl: "https://github.com/acme/cart/issues/41" };
const AWAITING = (): TaskDetail => ({ ...publishedDetail(), publication: null, currentRevision: null, task: summaryOf({ status: "published", authorUserId: null as never, authorName: null }), planning: planningOf({ status: "awaiting", source: SOURCE, eligibility: { canStart: true, reason: null } } as never) });

function loadOf(view = {}, detail = AWAITING()): WorkDetailLoad {
  return { taskId: T, work: { kind: "ready", snapshot: snapshotOf(view, detail) } };
}

function renderDetail(initial: WorkDetailLoad) {
  return render(<WorkDetail project={CART_PROJECT} initial={initial} />);
}

async function recheck() {
  await act(async () => void window.dispatchEvent(new Event("focus")));
}

describe("WorkDetail capabilities", () => {
  it("returns to the assigned work list without using the project menu", () => {
    renderDetail(loadOf());
    expect(screen.getByRole("link", { name: "Voltar para Trabalho atribuído" }).getAttribute("href")).toBe(`/projects/${P}/work`);
  });

  it("UT-155 shows operator controls for an eligible explicit planning action", async () => {
    renderDetail(loadOf());
    expect((screen.getByRole("button", { name: "Analisar próxima etapa" }) as HTMLButtonElement).disabled).toBe(false);
    await openDetails();
    expect(screen.getByText(/Você é a pessoa operadora/)).toBeTruthy();
  });

  it("UT-047 shows an observer the not-started state without fabricated activity", async () => {
    renderDetail(loadOf({ viewerCanOperate: false, reason: "operator_required" }));
    expect(within(screen.getByRole("region", { name: "Estado e ações da etapa" })).getByText("Trabalho ainda não iniciado")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Linha do tempo" }));
    expect(screen.queryByText("Intenção refinada")).toBeNull();
    expect(screen.queryByText("Issue publicada")).toBeNull();
    expect(screen.getByText("Fonte verificada no GitHub")).toBeTruthy();
    await openDetails();
    expect(screen.getByText(/Você acompanha em modo leitura/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("UT-050 keeps an observer read-only when a polled claim becomes claimed by someone else", async () => {
    const pending = { taskId: T, state: "pending" as const, operatorId: null, reason: null };
    byId.mockResolvedValue(AWAITING());
    byTask.mockResolvedValue(viewOf({ viewerCanOperate: false, reason: "operator_required" }));
    renderDetail(loadOf({ viewerCanOperate: false, claim: pending }));
    expect(screen.getByText("Reivindicação pendente")).toBeTruthy();
    await recheck();
    expect(await screen.findByText("Reivindicada · outra pessoa do projeto")).toBeTruthy();
    await openDetails();
    expect(screen.getByText("Reivindicada")).toBeTruthy();
    expect(screen.getByText(/Operador: outra pessoa do projeto/)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not show a pending claimant as the operator", async () => {
    renderDetail(loadOf({ viewerCanOperate: false, claim: { taskId: T, state: "pending", operatorId: null, reason: null } }));
    await openDetails();
    expect(screen.queryByText(/Operador:/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Analisar próxima etapa" })).toBeNull();
  });

  it("blocks controls and explains a changed source", () => {
    renderDetail(loadOf({ sourceChanged: true }));
    expect(screen.getByRole("alert").textContent).toContain("O texto da Issue mudou no GitHub");
  });
});
