import { describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { PublicationController } from "../src/controllers/publicationController";
import { createTasksRouter } from "../src/routers/tasks";
import { startFixture } from "./publication-support";

const projectId = "00000000-0000-4000-8000-000000000001";
const taskId = "00000000-0000-4000-8000-000000000042";
const requestKey = "00000000-0000-4000-8000-000000000099";
const scope = { projectId, taskId };

describe("tasks.publication router", () => {
  it("lets a reader get the stage but refuses their start without creating a publication", async () => {
    const fixture = startFixture();
    const controller = new PublicationController({ service: fixture.service, authorization: { requireRead: async () => ({} as never), requireOperate: async ({ actorId }) => { if (actorId !== "operator") throw new TaskError("operator_required"); return {} as never; } } });
    const callerFor = (userId: string) => createTasksRouter(undefined, undefined, { publication: controller }).createCaller({ principal: { userId, sessionId: "session" }, requestId: "publication-router-test" });
    const operator = await callerFor("operator").publication.get(scope);
    const reader = await callerFor("reader").publication.get(scope);
    expect(reader).toEqual(operator);
    await expect(callerFor("reader").publication.start({ ...scope, requestKey, baseBranch: "development", choice: { agent: "claude", model: "opus", effort: "max" } })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(fixture.records).toHaveLength(0);
  });

  it("rechecks current ownership before starting and preserves the in-flight attempt", async () => {
    const fixture = startFixture();
    let owner = "old-owner";
    const controller = new PublicationController({ service: fixture.service, authorization: { requireRead: async () => ({} as never), requireOperate: async ({ actorId }) => { if (actorId !== owner) throw new TaskError("operator_required"); return {} as never; } } });
    const callerFor = (userId: string) => createTasksRouter(undefined, undefined, { publication: controller }).createCaller({ principal: { userId, sessionId: "session" }, requestId: "publication-owner-test" });
    const start = { ...scope, requestKey, baseBranch: "development", choice: { agent: "claude" as const, model: "opus", effort: "max" } };
    const started = await callerFor(owner).publication.start(start);
    owner = "new-owner";
    await expect(callerFor("old-owner").publication.start({ ...start, requestKey: "00000000-0000-4000-8000-000000000098" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(fixture.records[0]).toMatchObject({ id: started.id, state: "publishing", sessionId: "session-1" });
    await fixture.publications.finish({ id: started.id, revision: 1, state: "opened", prUrl: "https://github.com/acme/app/pull/57", reason: null, report: null, at: new Date("2026-11-28T12:00:00Z") });
    const next = await callerFor("new-owner").publication.start({ ...start, requestKey: "00000000-0000-4000-8000-000000000097" });
    expect(fixture.records).toHaveLength(2);
    expect(next.state).toBe("publishing");
  });
});
