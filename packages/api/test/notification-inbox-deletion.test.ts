import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedSpecFlowTask } from "./issue-deletion-seed";
import { closeIssueDeletion, issueDeletionFixture, type IssueDeletionFixture } from "./issue-deletion-support";
import { ISSUE_41 } from "./issue-deletion-world";
import { inboxCaller, seedInbox } from "./support/notificationInbox";

let f: IssueDeletionFixture;
beforeAll(async () => { f = await issueDeletionFixture(); });
afterAll(closeIssueDeletion);

describe("notification inbox and work deletion", () => {
  it("V-05g removes the items of a deleted work", async () => {
    const seeded = await seedSpecFlowTask(f.database, f.client, { projectId: f.project.id, authorId: f.member.id, messageCount: 1 });
    f.world.issue = { ...ISSUE_41, nodeId: "I_fixture_41", number: 41 };
    await seedInbox(f.database, [{ userId: f.member.id, taskId: seeded.task, projectId: f.project.id }]);
    const caller = inboxCaller(f.database, f.member.id);
    expect(await caller.unreadCount()).toMatchObject({ count: 1, latest: { issueNumber: 41, issueTitle: "Exportar relatório" } });
    const target = { kind: "task" as const, projectId: f.project.id, taskId: seeded.task };
    const preview = await f.caller(f.member.id).preview(target);
    const started = await f.caller(f.member.id).start({ target, fingerprint: preview.fingerprint, requestKey: crypto.randomUUID() });
    await f.drain();
    expect((await f.caller(f.member.id).status({ operationId: started.operationId })).state).toBe("completed");
    expect(await caller.list({})).toEqual({ items: [], nextCursor: null });
  });
});
