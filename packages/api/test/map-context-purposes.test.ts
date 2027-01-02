import { describe, expect, it, vi } from "vitest";
import { receivesMapContext } from "../src/application/services/map-context/mapContextPurposes";
import { SessionMapContext } from "../src/application/services/map-context/sessionMapContext";

describe("map context purposes", () => {
  it("V-02b skips map preparation for publication, manual test and map reconciliation", async () => {
    const forTask = vi.fn(async () => null);
    const recordDelivery = vi.fn(async () => undefined);
    const writeSessionFile = vi.fn(async () => "/tmp/mapa-contexto.md");
    const context = new SessionMapContext({ forTask, recordDelivery, file: () => "" }, { writeSessionFile }, { delivered: () => undefined });
    const session = { purpose: "publish", taskId: "task", projectId: "project" } as never;
    expect(await context.deliver(session, "/tmp/anexos")).toBeNull();
    expect(forTask).not.toHaveBeenCalled();
    expect(writeSessionFile).not.toHaveBeenCalled();
    expect(recordDelivery).not.toHaveBeenCalled();
  });

  it("BR-01 includes work sessions and excludes publication, manual test and map reconciliation", () => {
    for (const purpose of ["route", "generate_tasks", "plan_item", "review", "review_execute", "qa", "qa_execute", "execution_review", "regression", "regression_execute"] as const) expect(receivesMapContext(purpose)).toBe(true);
    for (const purpose of ["publish", "manual_test", "map_reconciliation"] as const) expect(receivesMapContext(purpose)).toBe(false);
  });
});
