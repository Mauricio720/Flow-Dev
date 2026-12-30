import { afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { tasks } from "../src/infra/database/schema";
import { DrizzleBaseIntegrationDao } from "../src/infra/database/dao/worktrees/drizzleBaseIntegrationDao";
import { closeTaskFixture } from "./task-api-support";
import { publishedTask } from "./planning-support";

afterEach(closeTaskFixture);

describe("DrizzleBaseIntegrationDao", () => {
  it("allows only one resolving record per task", async () => {
    const setup = await publishedTask();
    const dao = new DrizzleBaseIntegrationDao(setup.database);
    expect((await dao.insert(record(setup.taskId, "resolving"))).result).toBe("resolving");
    expect(await dao.insert(record(setup.taskId, "resolving"))).toBe("already_resolving");
    const otherTaskId = await insertOtherTask(setup);
    expect((await dao.insert(record(otherTaskId, "resolving"))).result).toBe("resolving");
  });

  it("deletes integration records with their task", async () => {
    const setup = await publishedTask();
    const dao = new DrizzleBaseIntegrationDao(setup.database);
    const taskId = await insertOtherTask(setup);
    await dao.insert(record(taskId, "current"));
    const ids = await dao.idsForTask(taskId);
    await setup.database.delete(tasks).where(eq(tasks.id, taskId));
    expect(ids).toHaveLength(1);
    expect(await dao.idsForTask(taskId)).toEqual([]);
  });

  it("finishes a resolving row once and preserves the first result", async () => {
    const setup = await publishedTask();
    const dao = new DrizzleBaseIntegrationDao(setup.database);
    const created = await dao.insert(record(setup.taskId, "resolving"));
    if (created === "already_resolving") throw new Error("Fixture did not create a resolving record");
    const finishedAt = new Date("2026-12-29T12:00:00.000Z");
    expect((await dao.finish({ id: created.id, result: "failed", failure: "git_failed", finishedAt }))?.failure).toBe("git_failed");
    expect(await dao.finish({ id: created.id, result: "integrated" })).toBeNull();
    expect(await dao.latest({ taskId: setup.taskId, moment: "regression" })).toMatchObject({ result: "failed", failure: "git_failed", finishedAt });
  });
});

function record(taskId: string, result: "resolving" | "current") {
  return { taskId, cycleId: null, round: null, publicationId: null, moment: "regression" as const, baseBranch: "main", baseSha: null, result, files: [], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null };
}

async function insertOtherTask(setup: Awaited<ReturnType<typeof publishedTask>>) {
  const id = randomUUID();
  await setup.client`insert into tasks (id, project_id, author_user_id, repository_id, repository_node_id, status, version, title) values (${id}, ${setup.project.id}, ${setup.ownerId}, '203', ${`R_${id}`}, 'published', 1, 'Outra tarefa')`;
  return id;
}
