import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { usePolling } from "./usePolling";

const INTERVAL_MS = 15_000;

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
}

describe("V-09 usePolling and the hidden tab", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    setVisibility("hidden");
  });

  it("V-09a keeps polling a hidden tab when asked to", () => {
    const poll = vi.fn();
    renderHook(() => usePolling(poll, INTERVAL_MS, { whenHidden: true }));
    act(() => void vi.advanceTimersByTime(30_000));
    expect(poll).toHaveBeenCalledTimes(2);
  });

  it("V-09b stops while hidden by default and resumes when visible again", () => {
    const poll = vi.fn();
    renderHook(() => usePolling(poll, INTERVAL_MS));
    act(() => void vi.advanceTimersByTime(30_000));
    expect(poll).not.toHaveBeenCalled();
    setVisibility("visible");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(poll).toHaveBeenCalledTimes(1);
  });
});
