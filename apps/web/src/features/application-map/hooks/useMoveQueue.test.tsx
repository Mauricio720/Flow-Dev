import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useMoveQueue } from "./useMoveQueue";

const move = (entityId: string, x: number) => ({ entityId, x, y: 0 });

describe("map move queue", () => {
  it("sends the latest position of each figure once after the arrows settle", () => {
    vi.useFakeTimers();
    const send = vi.fn();
    const { result } = renderHook(() => useMoveQueue(send));
    act(() => { for (const item of [move("a", 1), move("a", 2), move("b", 3)]) result.current.enqueue(item); result.current.flushLater(); });
    act(() => vi.advanceTimersByTime(599));
    expect(send).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(send.mock.calls).toEqual([[[move("a", 2), move("b", 3)]]]);
  });

  it("sends what is pending when the screen closes and nothing when the queue is empty", () => {
    vi.useFakeTimers();
    const send = vi.fn();
    const pending = renderHook(() => useMoveQueue(send));
    act(() => { pending.result.current.enqueue(move("a", 5)); pending.result.current.flushLater(); });
    pending.unmount();
    act(() => vi.advanceTimersByTime(600));
    expect(send.mock.calls).toEqual([[[move("a", 5)]]]);
    renderHook(() => useMoveQueue(send)).unmount();
    expect(send).toHaveBeenCalledTimes(1);
  });
});
