import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TasksController } from "../src/controllers/tasksController";
import { DrizzleTaskDao } from "../src/infra/database/dao/tasks/drizzleTaskDao";
import { createTasksRouter } from "../src/routers/tasks";
import { assignedFixture, closeAssigned, rejection, resetAssigned, type AssignedFixture } from "./assigned-support";

let f: AssignedFixture;
beforeAll(async () => { f = await assignedFixture(); });
beforeEach(() => resetAssigned(f));
afterAll(closeAssigned);

describe("imported tasks stay out of the authoring surface", () => {
  it("opens an imported task read-only, without listing it or accepting authoring commands", async () => {
    const { taskId } = await f.caller(f.u1.id).claim(f.claimInput());
    const authoring = createTasksRouter(new TasksController(new DrizzleTaskDao(f.database), f.repositories)).createCaller({ principal: { userId: f.u1.id, sessionId: crypto.randomUUID() }, requestId: "authoring", responseHeaders: undefined });
    expect((await authoring.list({ projectId: f.project.id, limit: 30 })).items).toHaveLength(0);
    await expect(authoring.byId({ projectId: f.project.id, taskId })).resolves.toMatchObject({ task: { id: taskId, authorName: null }, currentRevision: null, permissions: { canEdit: false }, viewerCanAuthor: false });
    const command = { projectId: f.project.id, taskId, requestKey: crypto.randomUUID(), expectedVersion: 1, message: "Reescrever a issue" };
    expect(await rejection(authoring.send(command))).toMatchObject({ code: "NOT_FOUND", reason: "task_unavailable" });
  });
});
