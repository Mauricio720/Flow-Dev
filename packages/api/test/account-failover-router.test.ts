import { afterEach, describe, expect, it } from "vitest";
import { AccountFailoverController } from "../src/controllers/accountFailoverController";
import { createWorkAccountsRouter } from "../src/routers/workAccounts";
import { closeTaskFixture } from "./task-api-support";
import { failoverServices } from "./account-failover-support";

afterEach(closeTaskFixture);

async function failoverCallers() {
  const { setup, service } = await failoverServices();
  const router = createWorkAccountsRouter(undefined, undefined, new AccountFailoverController(service));
  const callerFor = (userId: string) => router.createCaller({ principal: { userId }, requestId: "account-failover" });
  const strangerId = "00000000-0000-4000-8000-0000000000aa";
  return { setup, owner: callerFor(setup.ownerId), reader: callerFor(setup.readerId), stranger: callerFor(strangerId) };
}

describe("tasks.workAccounts failover procedures", () => {
  it("V-02f maps a reader write to FORBIDDEN and an old version to CONFLICT", async () => {
    const { setup, owner, reader } = await failoverCallers();
    expect(await owner.setFailover({ taskId: setup.taskId, enabled: true, version: 0 })).toEqual({ enabled: true, version: 1, canEdit: true });
    await expect(reader.setFailover({ taskId: setup.taskId, enabled: false, version: 1 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(owner.setFailover({ taskId: setup.taskId, enabled: false, version: 0 })).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await reader.getFailover({ taskId: setup.taskId })).toEqual({ enabled: true, version: 1, canEdit: false });
  });

  it("V-02j reads a work without a row as enabled and saves it off from version 0", async () => {
    const { setup, owner, reader } = await failoverCallers();
    expect(await owner.getFailover({ taskId: setup.taskId })).toEqual({ enabled: true, version: 0, canEdit: true });
    await expect(reader.setFailover({ taskId: setup.taskId, enabled: false, version: 0 })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await owner.setFailover({ taskId: setup.taskId, enabled: false, version: 0 })).toEqual({ enabled: false, version: 1, canEdit: true });
    expect(await owner.getFailover({ taskId: setup.taskId })).toEqual({ enabled: false, version: 1, canEdit: true });
  });

  it("V-02g maps an unknown work and a person without access to NOT_FOUND", async () => {
    const { setup, owner, stranger } = await failoverCallers();
    await expect(owner.getFailover({ taskId: "00000000-0000-4000-8000-0000000000bb" })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(stranger.getFailover({ taskId: setup.taskId })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(stranger.setFailover({ taskId: setup.taskId, enabled: true, version: 0 })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
