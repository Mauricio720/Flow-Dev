import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { failoverServices } from "./account-failover-support";

afterEach(closeTaskFixture);

describe("AccountFailoverService", () => {
  it("V-02b reports a work without a row as enabled for the operator", async () => {
    const { setup, service } = await failoverServices();
    expect(await service.get({ taskId: setup.taskId, userId: setup.ownerId })).toEqual({ enabled: true, version: 0, canEdit: true });
    expect(await service.isEnabled(setup.taskId)).toBe(true);
  });

  it("V-02h lets the operator turn off a work without a row and keeps it off", async () => {
    const { setup, service, failover } = await failoverServices();
    expect(await service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: false, version: 0 })).toEqual({ enabled: false, version: 1, canEdit: true });
    expect(await failover.find(setup.taskId)).toEqual({ enabled: false, version: 1 });
    expect(await service.get({ taskId: setup.taskId, userId: setup.ownerId })).toEqual({ enabled: false, version: 1, canEdit: true });
    expect(await service.isEnabled(setup.taskId)).toBe(false);
  });

  it("V-02i refuses a reader who tries to turn off a work without a row", async () => {
    const { setup, service, failover } = await failoverServices();
    await expect(service.set({ taskId: setup.taskId, userId: setup.readerId, enabled: false, version: 0 })).rejects.toMatchObject({ reason: "not_operator" });
    expect(await failover.find(setup.taskId)).toBeNull();
  });

  it("V-02c lets the operator turn it on and reads the new state back", async () => {
    const { setup, service, failover } = await failoverServices();
    const saved = await service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: true, version: 0 });
    expect(saved).toEqual({ enabled: true, version: 1, canEdit: true });
    expect(await service.get({ taskId: setup.taskId, userId: setup.ownerId })).toEqual({ enabled: true, version: 1, canEdit: true });
    expect(await failover.find(setup.taskId)).toEqual({ enabled: true, version: 1 });
    expect(await service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: false, version: 1 })).toEqual({ enabled: false, version: 2, canEdit: true });
    expect(await service.isEnabled(setup.taskId)).toBe(false);
  });

  it("V-02d shows the state to a reader without letting them change it", async () => {
    const { setup, service, failover } = await failoverServices();
    await service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: true, version: 0 });
    expect(await service.get({ taskId: setup.taskId, userId: setup.readerId })).toEqual({ enabled: true, version: 1, canEdit: false });
    await expect(service.set({ taskId: setup.taskId, userId: setup.readerId, enabled: false, version: 1 })).rejects.toMatchObject({ reason: "not_operator" });
    expect(await failover.find(setup.taskId)).toEqual({ enabled: true, version: 1 });
  });

  it("V-02e refuses a write that carries an old version and keeps the state", async () => {
    const { setup, service, failover } = await failoverServices();
    await service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: true, version: 0 });
    await expect(service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: false, version: 0 })).rejects.toMatchObject({ reason: "stale" });
    await expect(service.set({ taskId: setup.taskId, userId: setup.ownerId, enabled: false, version: 5 })).rejects.toMatchObject({ reason: "stale" });
    expect(await failover.find(setup.taskId)).toEqual({ enabled: true, version: 1 });
  });
});
