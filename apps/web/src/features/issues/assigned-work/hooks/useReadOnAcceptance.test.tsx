import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useReadOnAcceptance } from "./useReadOnAcceptance";

const BUSY_SESSIONS = "manual-test:running";
const SETTLED_SESSIONS = "manual-test:ended";

describe("useReadOnAcceptance", () => {
  it("reads the publication again when a session settles after the acceptance", () => {
    const read = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook(({ key }) => useReadOnAcceptance(true, read, key), { initialProps: { key: BUSY_SESSIONS } });
    rerender({ key: SETTLED_SESSIONS });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it("does not read while the work is not accepted", () => {
    const read = vi.fn().mockResolvedValue(undefined);
    const { rerender } = renderHook(({ key }) => useReadOnAcceptance(false, read, key), { initialProps: { key: BUSY_SESSIONS } });
    rerender({ key: SETTLED_SESSIONS });
    expect(read).not.toHaveBeenCalled();
  });
});
