import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { setVisibility } from "@/test/media";
import { P } from "@/test/tasks";
import { activeItemOf, progressOf } from "@/test/work";
import type { ActiveItem } from "../contract";
import { useActiveWork } from "./useActiveWork";

const active = vi.mocked(trpc.assignedIssues.active.query);
const POLL_MS = 15_000;
const itemsOf = (count: number) => Array.from({ length: count }, (_, index) => activeItemOf({ taskId: `task-${index}`, title: `Trabalho ${index}` }));
const titlesOf = (items: ActiveItem[]) => items.map((item) => item.title);

async function advance(ms: number) {
  await act(async () => { await vi.advanceTimersByTimeAsync(ms); });
}

function renderList(items: ActiveItem[], nextCursor: string | null = null) {
  return renderHook(() => useActiveWork(P, { kind: "ready", page: { items, nextCursor } }));
}

describe("useActiveWork polling", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] }));

  it("V-08a reads the shown items again every 15 s and applies the new order and progress", async () => {
    const [first, second, third] = itemsOf(3);
    const moved = { ...third!, progress: progressOf({ stage: "execution", stageState: "current" }) };
    active.mockResolvedValue({ items: [moved, first!, second!], nextCursor: null });
    const { result } = renderList([first!, second!, third!]);
    await advance(POLL_MS - 1);
    expect(active).not.toHaveBeenCalled();
    await advance(1);
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "mine", limit: 3 });
    expect(titlesOf(result.current.items)).toEqual(["Trabalho 2", "Trabalho 0", "Trabalho 1"]);
    expect(result.current.items[0]!.progress.stage).toBe("execution");
  });

  it("V-08b does not read while the tab is hidden and reads when it becomes visible", async () => {
    active.mockResolvedValue({ items: itemsOf(1), nextCursor: null });
    renderList(itemsOf(1));
    act(() => setVisibility("hidden"));
    await advance(POLL_MS * 3);
    expect(active).not.toHaveBeenCalled();
    await act(async () => setVisibility("visible"));
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "mine", limit: 1 });
  });

  it("V-08c reads right away when the window gets focus while visible", async () => {
    active.mockResolvedValue({ items: itemsOf(2), nextCursor: null });
    renderList(itemsOf(2));
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(active).toHaveBeenCalledExactlyOnceWith({ projectId: P, filter: "mine", limit: 2 });
  });

  it("V-08c does not read on focus while the tab is hidden", async () => {
    renderList(itemsOf(2));
    act(() => setVisibility("hidden"));
    await act(async () => { window.dispatchEvent(new Event("focus")); });
    expect(active).not.toHaveBeenCalled();
  });

  it("V-08d refreshes at most 50 items and keeps a cursor to load the rest", async () => {
    const all = itemsOf(60);
    active.mockResolvedValueOnce({ items: all.slice(0, 50), nextCursor: "after-50" }).mockResolvedValueOnce({ items: all.slice(50), nextCursor: null });
    const { result } = renderList(all);
    await advance(POLL_MS);
    expect(active).toHaveBeenLastCalledWith({ projectId: P, filter: "mine", limit: 50 });
    expect(result.current.items).toHaveLength(50);
    expect(result.current.nextCursor).toBe("after-50");
    await act(async () => { await result.current.loadMore(); });
    expect(active).toHaveBeenLastCalledWith({ projectId: P, filter: "mine", cursor: "after-50" });
    expect(titlesOf(result.current.items)).toEqual(titlesOf(all));
  });

  it("V-08e keeps the shown list when a periodic read fails and recovers on the next one", async () => {
    const [first, second] = itemsOf(2);
    active.mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ items: [second!, first!], nextCursor: null });
    const { result } = renderList([first!, second!], "cursor-1");
    await advance(POLL_MS);
    expect(titlesOf(result.current.items)).toEqual(["Trabalho 0", "Trabalho 1"]);
    expect(result.current).toMatchObject({ nextCursor: "cursor-1", failure: null, busy: false });
    await advance(POLL_MS);
    expect(titlesOf(result.current.items)).toEqual(["Trabalho 1", "Trabalho 0"]);
  });

  it("V-08f keeps the last chosen filter when an older periodic read answers later", async () => {
    let answerMine: (page: { items: ActiveItem[]; nextCursor: null }) => void = () => undefined;
    const mine = new Promise<{ items: ActiveItem[]; nextCursor: null }>((resolve) => { answerMine = resolve; });
    const shared = activeItemOf({ taskId: "shared-1", title: "Do Bruno", operatorId: "operator-bruno" });
    active.mockReturnValueOnce(mine as never).mockResolvedValueOnce({ items: [shared], nextCursor: null });
    const { result } = renderList(itemsOf(1));
    await advance(POLL_MS);
    await act(async () => { await result.current.select("shared"); });
    await act(async () => { answerMine({ items: itemsOf(2), nextCursor: null }); await mine; });
    expect(result.current.filter).toBe("shared");
    expect(titlesOf(result.current.items)).toEqual(["Do Bruno"]);
  });
});

