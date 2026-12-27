import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useDialogHistory } from "./useDialogHistory";

const goBack = () => new Promise<void>((resolve) => {
  window.addEventListener("popstate", () => resolve(), { once: true });
  window.history.back();
});

describe("useDialogHistory", () => {
  it("closes the dialog when the browser goes back", async () => {
    const onBack = vi.fn();
    const { result } = renderHook(() => useDialogHistory(onBack));
    act(() => result.current.enter());
    await act(goBack);
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("removes its history entry when the dialog is closed on screen", async () => {
    const onBack = vi.fn();
    const { result } = renderHook(() => useDialogHistory(onBack));
    act(() => result.current.enter());
    act(() => result.current.leave());
    await waitFor(() => expect(window.history.state).toBeNull());
    expect(onBack).not.toHaveBeenCalled();
  });

  it("keeps a dialog that was reopened before the browser finished going back", async () => {
    const onBack = vi.fn();
    const { result } = renderHook(() => useDialogHistory(onBack));
    act(() => result.current.enter());
    act(() => result.current.leave());
    act(() => result.current.enter());
    await waitFor(() => expect(window.history.state).toEqual({ flowDevSessionDialog: true }));
    expect(onBack).not.toHaveBeenCalled();
  });
});
