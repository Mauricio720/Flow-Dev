import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { P } from "@/test/tasks";
import { OPERATOR_ID, activeItemOf } from "@/test/work";
import type { ActiveLoad } from "../contract";
import { ActiveWork } from "./ActiveWork";

const active = vi.mocked(trpc.assignedIssues.active.query);
const POLL_MS = 15_000;
const EMPTY_MESSAGE = "Você ainda não tem trabalho reivindicado neste projeto.";
const FAILURE_MESSAGE = "Não foi possível concluir a operação. O que já estava salvo continua disponível; tente novamente.";
const FAILED_READ = Object.assign(new Error("boom"), { data: { code: "INTERNAL_SERVER_ERROR" } });

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

function renderWork(initial: ActiveLoad) {
  render(<ActiveWork projectId={P} initial={initial} viewerId={OPERATOR_ID} />);
}

function pendingRead() {
  let fail: (error: Error) => void = () => undefined;
  const read = new Promise<never>((_, reject) => { fail = reject; });
  return { read, fail };
}

describe("ActiveWork polling", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }));

  it("V-08g does not poll over a pending load more and shows its failure", async () => {
    const more = pendingRead();
    active.mockReturnValueOnce(more.read);
    renderWork({ kind: "ready", page: { items: [activeItemOf()], nextCursor: "cursor-1" } });
    fireEvent.click(screen.getByRole("button", { name: "Carregar mais" }));
    await advance(POLL_MS);
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "mine", cursor: "cursor-1" });
    await act(async () => { more.fail(FAILED_READ); await more.read.catch(() => undefined); });
    expect(screen.getByRole("alert").textContent).toBe(FAILURE_MESSAGE);
  });

  it("V-08g does not poll over a pending filter change and shows its failure", async () => {
    const change = pendingRead();
    active.mockReturnValueOnce(change.read);
    renderWork({ kind: "ready", page: { items: [activeItemOf()], nextCursor: null } });
    fireEvent.click(screen.getByRole("button", { name: "Do projeto" }));
    await advance(POLL_MS);
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "shared", cursor: undefined });
    await act(async () => { change.fail(FAILED_READ); await change.read.catch(() => undefined); });
    expect(screen.getByRole("alert").textContent).toBe(FAILURE_MESSAGE);
  });

  it("clears the initial failure when polling recovers the list", async () => {
    active.mockResolvedValue({ items: [activeItemOf({ title: "Nova Issue" })], nextCursor: null });
    renderWork({ kind: "failed", failure: { code: "INTERNAL_SERVER_ERROR", reason: null } });
    expect(screen.getByRole("alert")).toBeTruthy();
    await advance(POLL_MS);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(within(screen.getByRole("list", { name: "Trabalho em andamento" })).getByText("Nova Issue")).toBeTruthy();
  });

  it("V-12c keeps the empty message on a failed refresh and shows a new item later", async () => {
    active.mockRejectedValueOnce(FAILED_READ).mockResolvedValue({ items: [activeItemOf({ title: "Nova Issue" })], nextCursor: null });
    renderWork({ kind: "ready", page: { items: [], nextCursor: null } });
    await advance(POLL_MS);
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "mine", limit: 20 });
    expect(screen.getByRole("status").textContent).toBe(EMPTY_MESSAGE);
    expect(screen.queryByRole("alert")).toBeNull();
    await advance(POLL_MS);
    expect(within(screen.getByRole("list", { name: "Trabalho em andamento" })).getByText("Nova Issue")).toBeTruthy();
  });
});
