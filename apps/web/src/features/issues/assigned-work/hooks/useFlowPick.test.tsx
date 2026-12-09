import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useFlowPick } from "./useFlowPick";

describe("useFlowPick", () => {
  it("V-07e keeps the manual pick while the flow id stays the same", () => {
    const { result, rerender } = renderHook(({ flowId }) => useFlowPick(flowId), { initialProps: { flowId: "a" } });
    expect(result.current[0]).toBe("a");
    act(() => result.current[1]("b"));
    rerender({ flowId: "a" });
    expect(result.current[0]).toBe("b");
  });

  it("V-07f follows the flow again when the flow id changes after a manual pick", () => {
    const { result, rerender } = renderHook(({ flowId }) => useFlowPick(flowId), { initialProps: { flowId: "a" } });
    act(() => result.current[1]("b"));
    rerender({ flowId: "c" });
    expect(result.current[0]).toBe("c");
  });
});
