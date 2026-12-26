import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { automationApi, automationDataOf, automationOf } from "@/test/automation";
import { SCOPE } from "@/test/planEditor";
import { terminalRejection } from "@/test/terminal";
import { useAutomation } from "./useAutomation";

const running = automationDataOf(automationOf({ revision: 1 }));
const pausedByFailure = automationDataOf(automationOf({ state: "paused", revision: 2, pause: { code: "stage_failed", reason: "A sessão caiu.", by: null, decideAt: null } }));

async function mount(data = running) {
  vi.useFakeTimers();
  automationApi.get.query.mockResolvedValue(data);
  const hook = renderHook(() => useAutomation(SCOPE, true));
  await act(async () => undefined);
  return hook;
}

const elapse = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

describe("useAutomation", () => {
  it("V-12a shows a pause from the next read within five seconds", async () => {
    const { result } = await mount();
    expect(result.current.view?.automation?.state).toBe("running");
    automationApi.get.query.mockResolvedValue(pausedByFailure);
    await elapse(5_000);
    expect(result.current.view?.automation?.pause?.reason).toBe("A sessão caiu.");
  });

  it.each(["completed", "cancelled"] as const)("V-12a stops reading once the automation is %s", async (state) => {
    await mount();
    automationApi.get.query.mockResolvedValue(automationDataOf(automationOf({ state, revision: 2 })));
    await elapse(3_000);
    const reads = automationApi.get.query.mock.calls.length;
    await elapse(30_000);
    expect(automationApi.get.query).toHaveBeenCalledTimes(reads);
  });

  it("V-12b tells that the automation changed and shows the new state", async () => {
    const { result } = await mount(pausedByFailure);
    automationApi.resume.mutate.mockRejectedValue(terminalRejection("automation_changed", "A automação mudou. Veja o estado atual.", "CONFLICT"));
    automationApi.get.query.mockResolvedValue(automationDataOf(automationOf({ revision: 3 })));
    await act(async () => { await result.current.resume(); });
    expect(automationApi.resume.mutate).toHaveBeenCalledWith({ ...SCOPE, revision: 2 });
    expect(result.current.failure).toBe("A automação mudou. Veja o estado atual.");
    expect(result.current.view?.automation).toMatchObject({ state: "running", revision: 3 });
  });
});
