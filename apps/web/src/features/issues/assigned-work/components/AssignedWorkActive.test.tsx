import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { P } from "@/test/tasks";
import { OPERATOR_ID, activeItemOf, progressOf, queueItemOf, queuePageOf, reviewProgressOf } from "@/test/work";
import type { WorkListLoad } from "../contract";
import { AssignedWork } from "./AssignedWork";
import { CART_PROJECT } from "@/test/tasks";

const claim = vi.mocked(trpc.assignedIssues.claim.mutate);
const active = vi.mocked(trpc.assignedIssues.active.query);
const EMPTY_ACTIVE = { items: [], nextCursor: null };

function loadOf(patch: Partial<WorkListLoad> = {}): WorkListLoad {
  return { queue: { kind: "ready", page: queuePageOf([queueItemOf()]) }, active: { kind: "ready", page: EMPTY_ACTIVE }, ...patch };
}

describe("AssignedWork active list", () => {
  it("UT-028 shows the Portuguese empty state when nothing is claimed", () => {
    render(<AssignedWork project={CART_PROJECT} viewerId={OPERATOR_ID} initial={loadOf()} />);
    expect(screen.getByText("Você ainda não tem trabalho reivindicado neste projeto.")).toBeTruthy();
  });

  it("UT-078 shows each item with its own unchanged block reason", () => {
    const items = [activeItemOf({ blockReason: "machine_unavailable" }), activeItemOf({ taskId: "t2", title: "Segunda Issue", issueNumber: 42, blockReason: "source_changed" })];
    render(<AssignedWork project={CART_PROJECT} viewerId={OPERATOR_ID} initial={loadOf({ active: { kind: "ready", page: { items, nextCursor: null } } })} />);
    const list = screen.getByRole("list", { name: "Trabalho em andamento" });
    const [first, second] = within(list).getAllByRole("listitem").filter((row) => row.parentElement === list);
    expect(first.textContent).toContain("A máquina vinculada não respondeu");
    expect(first.textContent).not.toContain("O texto da Issue mudou");
    expect(second.textContent).toContain("O texto da Issue mudou no GitHub");
    expect(second.textContent).not.toContain("A máquina vinculada");
  });

  it("switches to the shared list through the explicit filter", async () => {
    active.mockResolvedValue({ items: [activeItemOf({ operatorName: "Bruno" })], nextCursor: null });
    render(<AssignedWork project={CART_PROJECT} viewerId={OPERATOR_ID} initial={loadOf()} />);
    await userEvent.click(screen.getByRole("button", { name: "Do projeto" }));
    expect(await screen.findByText(/Operador: Bruno/)).toBeTruthy();
    expect(active).toHaveBeenCalledWith({ projectId: P, filter: "shared", cursor: undefined });
  });

  it("V-05h speaks to each person by identity in the shared list", async () => {
    const caveats = progressOf({ stage: "review", stageState: "yours", review: reviewProgressOf({ state: "caveats" }) });
    const own = activeItemOf({ taskId: "t1", title: "Minha revisão", operatorId: OPERATOR_ID, progress: caveats });
    const others = activeItemOf({ taskId: "t2", title: "Revisão do Bruno", issueNumber: 42, operatorId: "operator-bruno", operatorName: "Bruno", progress: caveats });
    active.mockResolvedValue({ items: [own, others], nextCursor: null });
    render(<AssignedWork project={CART_PROJECT} viewerId={OPERATOR_ID} initial={loadOf()} />);
    await userEvent.click(screen.getByRole("button", { name: "Do projeto" }));
    const list = await screen.findByRole("list", { name: "Trabalho em andamento" });
    const [first, second] = within(list).getAllByRole("listitem").filter((row) => row.parentElement === list);
    expect(first.textContent).toContain("Revisão · Aguardando você");
    expect(first.textContent).toContain("Aprovada com ressalvas na rodada 2.");
    expect(second.textContent).toContain("Revisão · Aguardando a pessoa operadora");
    expect(second.textContent).toContain("Aguardando a pessoa operadora continuar o fluxo.");
    expect(second.textContent).not.toContain("Aguardando você");
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "shared", cursor: undefined });
    expect(claim).not.toHaveBeenCalled();
  });
});
