import { describe, expect, it, vi } from "vitest";
import { createWorkNotificationRecorder } from "./workNotificationRecorder";
import type { NotificationDeliveryDao } from "../../database/dao/notificationDeliveryDao";

describe("WorkNotificationRecorder", () => {
  it("stores one inbox item and one delayed delivery per external channel", async () => {
    const insertIgnoringDuplicate = vi.fn(async (_input: Parameters<NotificationDeliveryDao["insertIgnoringDuplicate"]>[0]) => {});
    const insertIfAbsent = vi.fn(async () => {});
    const recorder = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, inbox: { insertIfAbsent } as never, channels: { readChannels: async () => CHANNEL_PREFERENCES }, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never, clock: () => new Date("2026-11-30T12:00:00Z"), log: vi.fn() });
    await recorder.record({ code: "EV-02", projectId: "project-1", taskId: "task-1", occurrence: "session-1:request-2", refs: { sessionId: "session-1" }, detail: { kind: "text", text: "x".repeat(3500) } });
    expect(insertIfAbsent).toHaveBeenCalledWith(expect.objectContaining({ userId: "user-1", taskId: "task-1", projectId: "project-1", occurrenceKey: "EV-02:task-1:session-1:request-2", content: {} }));
    expect(insertIgnoringDuplicate).toHaveBeenCalledTimes(2);
    expect(insertIgnoringDuplicate).toHaveBeenCalledWith(expect.objectContaining({ channel: "email", dueAt: new Date("2026-11-30T12:02:00Z"), nextAttemptAt: new Date("2026-11-30T12:02:00Z") }));
    expect(insertIgnoringDuplicate).toHaveBeenCalledWith(expect.objectContaining({ channel: "telegram", dueAt: new Date("2026-11-30T12:02:00Z"), nextAttemptAt: new Date("2026-11-30T12:02:00Z") }));
    expect(insertIgnoringDuplicate.mock.calls[0]?.[0].content.detail).toEqual({ kind: "text", text: `${"x".repeat(3000)}… continua no Flow Dev` });
  });
  it("skips the inbox when the app channel is disabled", async () => {
    const insertIgnoringDuplicate = vi.fn(async () => {});
    const insertIfAbsent = vi.fn(async () => {});
    const preferences = { ...CHANNEL_PREFERENCES, app: { ...CHANNEL_PREFERENCES.app, enabled: false } };
    const recorder = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, inbox: { insertIfAbsent } as never, channels: { readChannels: async () => preferences }, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never, clock: () => new Date(), log: vi.fn() });
    await recorder.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "o", refs: {} });
    expect(insertIfAbsent).not.toHaveBeenCalled();
    expect(insertIgnoringDuplicate).toHaveBeenCalledTimes(2);
  });
  it("does not insert without an operator and keeps deliveries when the inbox insert fails", async () => {
    const insertIgnoringDuplicate = vi.fn(async () => { throw new Error("db unavailable"); });
    const insertIfAbsent = vi.fn(async () => { throw new Error("db unavailable"); });
    const log = vi.fn();
    const dependencies = { deliveries: { insertIgnoringDuplicate } as never, inbox: { insertIfAbsent } as never, channels: { readChannels: async () => CHANNEL_PREFERENCES }, clock: () => new Date(), log };
    const noOperator = createWorkNotificationRecorder({ ...dependencies, claims: { claimByTask: async () => null } as never });
    await noOperator.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "o", refs: {} });
    expect(insertIgnoringDuplicate).not.toHaveBeenCalled();
    expect(insertIfAbsent).not.toHaveBeenCalled();
    const failing = createWorkNotificationRecorder({ ...dependencies, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never });
    await expect(failing.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "o", refs: {} })).resolves.toBeUndefined();
    expect(insertIgnoringDuplicate).toHaveBeenCalledTimes(2);
    expect(log).toHaveBeenLastCalledWith({ event: "notification_record_failed", kind: "EV-02", taskId: "t" });
  });
  it("retains intermediate notices only while automation is running", async () => {
    const insertIgnoringDuplicate = vi.fn(async () => {});
    const insertIfAbsent = vi.fn(async () => {});
    const recorder = createWorkNotificationRecorder({ deliveries: { insertIgnoringDuplicate } as never, inbox: { insertIfAbsent } as never, channels: { readChannels: async () => CHANNEL_PREFERENCES }, claims: { claimByTask: async () => ({ operatorUserId: "user-1" }) } as never, automations: { findActive: async () => ({ state: "running" }) } as never, clock: () => new Date(), log: vi.fn() });
    await recorder.record({ code: "EV-10", projectId: "p", taskId: "t", occurrence: "review", refs: {} });
    expect(insertIfAbsent).not.toHaveBeenCalled();
    await recorder.record({ code: "EV-02", projectId: "p", taskId: "t", occurrence: "question", refs: {} });
    expect(insertIfAbsent).toHaveBeenCalledTimes(1);
    await recorder.record({ code: "EV-29", projectId: "p", taskId: "t", occurrence: "automation:2", refs: { automationId: "automation" }, detail: { kind: "text", text: "A revisão terminou com ressalvas" } });
    expect(insertIfAbsent).toHaveBeenCalledTimes(2);
    expect(insertIfAbsent).toHaveBeenLastCalledWith(expect.objectContaining({ occurrenceKey: "EV-29:t:automation:2", content: { detail: "A revisão terminou com ressalvas" } }));
    expect(insertIgnoringDuplicate).toHaveBeenCalledTimes(4);
  });
});

const CHANNEL_PREFERENCES = { email: { enabled: true, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null }, app: { enabled: true, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null }, telegram: { enabled: false, groups: { waiting: true, completed: true, failures: true }, lastFailureAt: null } };
