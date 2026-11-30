import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QA_CYCLE_ID, qaContentOf, qaCycleOf, qaOf, qaPlanOf, qaRoundOf } from "@/test/qa";
import { taskApi } from "@/test/taskApi";
import type { QaCycleView } from "../qaContract";
import { useQaTab } from "./useQaTab";

const qaApi = taskApi.qa;
const POLL_MS = 3_000;
const SCOPE = { projectId: "00000000-0000-4000-8000-000000000001", taskId: "00000000-0000-4000-8000-000000000002" };
const OTHER_SCOPE = { ...SCOPE, taskId: "00000000-0000-4000-8000-000000000003" };

const advance = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const serveCycle = (patch: Partial<QaCycleView>) => qaApi.get.query.mockResolvedValue(qaOf(qaCycleOf(patch)));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  qaApi.get.query.mockReset();
  qaApi.content.query.mockReset().mockResolvedValue(qaContentOf("# Relatório"));
  qaApi.plan.query.mockReset().mockResolvedValue(qaPlanOf());
});
afterEach(() => vi.useRealTimers());

describe("useQaTab polling", () => {
  it("V-10b reads the state every 3 s while the cycle is not final and stops on unmount", async () => {
    serveCycle({ state: "reviewing" });
    const { unmount } = renderHook(() => useQaTab(SCOPE));
    await advance(0);
    expect(qaApi.get.query).toHaveBeenCalledTimes(1);
    await advance(POLL_MS);
    await advance(POLL_MS);
    expect(qaApi.get.query).toHaveBeenCalledTimes(3);
    unmount();
    await advance(POLL_MS * 3);
    expect(qaApi.get.query).toHaveBeenCalledTimes(3);
  });

  it.each(["approved", "accepted", "stopped"] as const)("V-10b stops polling once the cycle is %s", async (state) => {
    serveCycle({ state });
    renderHook(() => useQaTab(SCOPE));
    await advance(0);
    await advance(POLL_MS * 3);
    expect(qaApi.get.query).toHaveBeenCalledTimes(1);
  });

  it.each([["caveats", false], ["failed", false], ["approved", true]] as const)("V-10b keeps observing a %s cycle (pending request: %s)", async (state, pending) => {
    serveCycle({ state, pending });
    renderHook(() => useQaTab(SCOPE));
    await advance(0);
    await advance(POLL_MS * 2);
    expect(qaApi.get.query).toHaveBeenCalledTimes(3);
  });

  it("V-10b leaves the previous work alone after switching to another one", async () => {
    serveCycle({ state: "reviewing" });
    const { rerender, result } = renderHook((scope) => useQaTab(scope), { initialProps: SCOPE });
    await advance(0);
    qaApi.get.query.mockClear();
    rerender(OTHER_SCOPE);
    expect(result.current.view).toBeNull();
    await advance(0);
    await advance(POLL_MS);
    expect(qaApi.get.query.mock.calls.every(([scope]) => scope.taskId === OTHER_SCOPE.taskId)).toBe(true);
    expect(qaApi.get.query).toHaveBeenCalledTimes(2);
  });

  it("V-10b reads once and does not poll when there is no cycle", async () => {
    qaApi.get.query.mockResolvedValue(qaOf(null));
    renderHook(() => useQaTab(SCOPE));
    await advance(0);
    await advance(POLL_MS * 3);
    expect(qaApi.get.query).toHaveBeenCalledTimes(1);
  });
});

describe("useQaTab content", () => {
  const roundOne = qaRoundOf(1);

  it("V-10c fetches the report and the plan once per version across polls, only for the selected round", async () => {
    serveCycle({ state: "executing", stepRole: "execute", round: 1, rounds: [roundOne, qaRoundOf(2, { reportVersionId: null, reportPath: null, verdict: null })] });
    const { result } = renderHook(() => useQaTab(SCOPE));
    await advance(0);
    await advance(POLL_MS * 3);
    expect(qaApi.content.query).toHaveBeenCalledTimes(1);
    expect(qaApi.content.query).toHaveBeenCalledWith({ ...SCOPE, cycleId: QA_CYCLE_ID, round: 1 });
    expect(qaApi.plan.query).toHaveBeenCalledTimes(1);
    expect(result.current.report.content?.report).toEqual({ markdown: "# Relatório" });
  });

  it("V-10c does not read the plan while it is still being planned and reads it once planning ends", async () => {
    serveCycle({ state: "reviewing", stepRole: "qa_plan" });
    renderHook(() => useQaTab(SCOPE));
    await advance(0);
    expect(qaApi.plan.query).not.toHaveBeenCalled();
    serveCycle({ state: "reviewing", stepRole: "qa" });
    await advance(POLL_MS);
    await advance(POLL_MS);
    expect(qaApi.plan.query).toHaveBeenCalledTimes(1);
  });

  it("V-10c ignores a late answer of a superseded version", async () => {
    let releaseFirst: (value: ReturnType<typeof qaContentOf>) => void = () => undefined;
    qaApi.content.query.mockReset().mockReturnValueOnce(new Promise((resolve) => { releaseFirst = resolve; })).mockResolvedValue(qaContentOf("# Versão nova"));
    serveCycle({ state: "executing", stepRole: "execute", rounds: [roundOne] });
    const { result } = renderHook(() => useQaTab(SCOPE));
    await advance(0);
    serveCycle({ state: "executing", stepRole: "execute", rounds: [qaRoundOf(1, { reportVersionId: "00000000-0000-4000-8000-0000000000e9" })] });
    await advance(POLL_MS);
    await act(async () => releaseFirst(qaContentOf("# Versão velha")));
    expect(result.current.report.content?.report).toEqual({ markdown: "# Versão nova" });
  });

  it("V-10d follows the newest round with a report and keeps an explicit earlier reading", async () => {
    const imagesOf = (id: string) => [{ sourcePath: "docs/qa/evidence/x.png", imageId: id, failure: null }];
    qaApi.content.query.mockImplementation(async ({ round }) => qaContentOf(`# Rodada ${round}`, imagesOf(`img-${round}`)));
    serveCycle({ state: "executing", stepRole: "execute", round: 2, rounds: [roundOne, qaRoundOf(2)] });
    const { result } = renderHook(() => useQaTab(SCOPE));
    await advance(0);
    expect(result.current.selectedRound).toBe(2);
    serveCycle({ state: "reviewing", stepRole: "qa", round: 3, rounds: [roundOne, qaRoundOf(2), qaRoundOf(3)] });
    await advance(POLL_MS);
    expect(result.current.selectedRound).toBe(3);
    expect(result.current.report.content).toEqual(qaContentOf("# Rodada 3", imagesOf("img-3")));
    act(() => result.current.select(1));
    await advance(0);
    serveCycle({ state: "reviewing", stepRole: "qa", round: 4, rounds: [roundOne, qaRoundOf(2), qaRoundOf(3), qaRoundOf(4)] });
    await advance(POLL_MS);
    expect(result.current.selectedRound).toBe(1);
    expect(result.current.report.content).toEqual(qaContentOf("# Rodada 1", imagesOf("img-1")));
  });
});
