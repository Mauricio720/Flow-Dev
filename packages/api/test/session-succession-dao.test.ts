import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { successionWorld, SUCCESSION_AT } from "./session-succession-support";

afterEach(closeTaskFixture);

describe("DrizzleSessionSuccessionDao.succeed", () => {
  it("V-04a ends the old session and queues a successor that copies what REQ-010 lists", async () => {
    const { runningSession, dao, successor, sessionById, account } = await successionWorld();
    const old = await runningSession({ purpose: "review", agent: "codex", model: "gpt-5.5", effort: "high", branch: "flow/issue-52", dirty: true, permissionMode: "accept_edits" });
    const next = successor();
    const result = await dao.succeed({ oldSessionId: old.id, oldStatus: "ended", reason: "limite", at: SUCCESSION_AT, successor: next });
    expect(result).toEqual({ successorId: next.id });
    expect(await sessionById(old.id)).toMatchObject({ status: "ended", endedAt: SUCCESSION_AT, endReason: "limite", endRequestedAt: null });
    expect(await sessionById(next.id)).toMatchObject({ status: "opening", continuesSessionId: old.id, purpose: "review", agent: "codex", model: "gpt-5.5", effort: "high", branch: "flow/issue-52", dirty: true, permissionMode: "accept_edits", checkoutPath: old.checkoutPath, taskId: old.taskId, userId: old.userId, runtime: "flow_dev", hostId: "host-h", workerId: null, agentAccountId: account.id, preparedAt: SUCCESSION_AT, startedAt: null });
  });

  it("V-04b marks the old session as a launch failure when the limit came before it started", async () => {
    const { runningSession, succeed, sessionById } = await successionWorld();
    const old = await runningSession({ status: "opening", workerId: null });
    const result = await succeed(old.id, "launch_failed");
    expect(result).toMatchObject({ successorId: expect.any(String) });
    expect(await sessionById(old.id)).toMatchObject({ status: "launch_failed", launchFailedAt: SUCCESSION_AT, launchError: "limite" });
  });

  it("V-04c creates one successor when two calls race for the same old session", async () => {
    const { runningSession, succeed, setup } = await successionWorld();
    const old = await runningSession();
    const results = await Promise.all([succeed(old.id), succeed(old.id)]);
    expect(results.filter((result) => result === "already_succeeded")).toHaveLength(1);
    const rows = await setup.client`select id from task_terminal_sessions where continues_session_id = ${old.id}`;
    expect(rows).toHaveLength(1);
  });
});
