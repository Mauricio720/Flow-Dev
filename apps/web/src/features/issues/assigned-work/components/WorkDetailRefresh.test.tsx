import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { CART_PROJECT, P, T, decisionOf, planningOf, publishedDetail, summaryOf } from "@/test/tasks";
import { snapshotOf, viewOf } from "@/test/work";
import type { TaskDetail, WorkDetailLoad } from "../contract";
import { WorkDetail } from "./WorkDetail";

const byTask = vi.mocked(trpc.assignedIssues.byTask.query);
const byId = vi.mocked(trpc.tasks.byId.query);
const SOURCE = { snapshotId: "s1", revision: 1, origin: "external", contentHash: "abcdef0123456789", issueNumber: 41, issueUrl: "https://github.com/acme/cart/issues/41" };
const AWAITING = (): TaskDetail => ({ ...publishedDetail(), publication: null, currentRevision: null, task: summaryOf({ status: "published", authorUserId: null as never, authorName: null }), planning: planningOf({ status: "awaiting", source: SOURCE, eligibility: { canStart: true, reason: null } } as never) });

function loadOf(detail = AWAITING()): WorkDetailLoad {
  return { taskId: T, work: { kind: "ready", snapshot: snapshotOf({}, detail) } };
}

function renderDetail(initial: WorkDetailLoad) {
  return render(<WorkDetail project={CART_PROJECT} initial={initial} />);
}

async function recheck() {
  await act(async () => void window.dispatchEvent(new Event("focus")));
}

describe("WorkDetail refresh", () => {
  it("UT-156 clears the private cached work after a refresh denies repository access", async () => {
    byId.mockResolvedValue(AWAITING());
    byTask.mockRejectedValue(Object.assign(new Error("x"), { data: { code: "PRECONDITION_FAILED", reason: "repository_authorization_needed" } }));
    renderDetail(loadOf());
    expect(screen.getByRole("heading", { name: /Corrigir total do carrinho/ })).toBeTruthy();
    await recheck();
    expect(await screen.findByRole("button", { name: "Autorizar repositórios no GitHub" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: /Corrigir total do carrinho/ })).toBeNull();
    expect(screen.queryByText(/Hash/)).toBeNull();
  });

  it("UT-032 keeps the same task and stored stage when reopened repeatedly after reconnect", async () => {
    const reviewing = { ...AWAITING(), planning: planningOf({ status: "review", eligibility: { canStart: true, reason: null }, decision: decisionOf({ matchesCurrentSource: true } as never) } as never) };
    byId.mockResolvedValue(reviewing);
    byTask.mockResolvedValue(viewOf());
    renderDetail(loadOf(reviewing));
    await recheck();
    await recheck();
    expect(byTask).toHaveBeenCalledWith({ projectId: P, taskId: T });
    expect(screen.getByRole("region", { name: "Planejamento" })).toBeTruthy();
    expect(screen.getAllByText("Revisar a rota e aprovar o planejamento")).toHaveLength(1);
  });

  it("keeps the last confirmed content visible on a transient failure", async () => {
    byId.mockResolvedValue(AWAITING());
    byTask.mockRejectedValue(Object.assign(new Error("x"), { data: { code: "SERVICE_UNAVAILABLE", reason: "provider_unavailable" } }));
    renderDetail(loadOf());
    await recheck();
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Corrigir total do carrinho/ })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
  });
});
