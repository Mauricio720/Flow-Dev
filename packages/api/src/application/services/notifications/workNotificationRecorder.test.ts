import { describe, expect, it, vi } from "vitest";
import { createWorkNotificationRecorder } from "./workNotificationRecorder";

describe("WorkNotificationRecorder", () => {
  it("stores an operator's event with a two minute delay and occurrence key", async () => {
    const insertIgnoringDuplicate = vi.fn(async () => {});
    const recorder = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never, clock: () => new Date("2026-11-30T12:00:00Z"), log: vi.fn() });
    await recorder.record({ code: "EV-02", projectId: "project-1", taskId: "task-1", occurrence: "session-1:request-2", refs: { sessionId: "session-1" } });
    expect(insertIgnoringDuplicate).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1", taskId: "task-1", projectId: "project-1", occurrenceKey: "EV-02:task-1:session-1:request-2", dueAt: new Date("2026-11-30T12:02:00Z"), nextAttemptAt: new Date("2026-11-30T12:02:00Z") }));
  });
  it("does not insert without a current operator and swallows persistence errors", async () => {
    const insertIgnoringDuplicate = vi.fn(async () => { throw new Error("db unavailable"); });
    const log = vi.fn();
    const noOperator = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, claims: { claimByTask: async () => null } as never, clock: () => new Date(), log });
    await noOperator.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "o", refs: {} });
    expect(insertIgnoringDuplicate).not.toHaveBeenCalled();
    const failing = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never, clock: () => new Date(), log });
    await expect(failing.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "o", refs: {} })).resolves.toBeUndefined();
    expect(log).toHaveBeenCalledWith({ event: "notification_record_failed", kind: "EV-02", taskId: "t" });
  });
});
