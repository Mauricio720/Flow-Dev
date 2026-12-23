import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { manifestWith } from "../src/application/services/tasks-set/manifestFixture";
import { taskFileWith } from "../src/application/services/tasks-set/taskFileFixture";
import { captured, versionsByPath, writeFileIn } from "./artifact-capture-support";
import { FOLDER, T10 } from "./plan-support";
import { closeTaskFixture } from "./task-api-support";
import { seedVersions } from "./task-set-support";
import { openedSession } from "./terminal-event-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const MANIFEST = `${FOLDER}/_tasks.md`;
const TASK_ONE = `${FOLDER}/task_01.md`;

async function sessionWithSpec(purpose: "generate_tasks" | "route") {
  const world = await openedSession();
  await seedVersions(world.setup, { path: `${FOLDER}/spec.md`, versions: [{ skill: "spec-writer", content: "# Spec", at: T10 }] });
  await world.setup.database.update(taskTerminalSessions).set({ purpose }).where(eq(taskTerminalSessions.id, world.sessionId));
  return world;
}

async function writeTaskSet(clone: string) {
  await writeFileIn(clone, MANIFEST, manifestWith({ ids: ["task_01"] }));
  await writeFileIn(clone, TASK_ONE, taskFileWith({ status: "pending", minis: [false] }));
}

describe("capture in a task generation session", () => {
  it("captures the task files a shell command wrote in the spec folder, once per content, so the task set shows up", async () => {
    const world = await sessionWithSpec("generate_tasks");
    await writeTaskSet(world.clone);
    expect(await captured(world, world.sessionId, "stop")).toEqual({ files: 2, created: 2, failures: 0 });
    expect(await captured(world, world.sessionId, "stop")).toEqual({ files: 0, created: 0, failures: 0 });
    const versions = await versionsByPath(world);
    expect([versions[MANIFEST]?.[0]?.skill, versions[TASK_ONE]?.[0]?.skill]).toEqual(["spec-to-tasks", "spec-to-tasks"]);
    const { set } = await world.harness.caller.taskSet.get({ projectId: world.setup.project.id, taskId: world.setup.taskId });
    expect(set!.tasks.map((task) => task.id)).toEqual(["task_01"]);
  });

  it("ignores Markdown files outside the folder of the task's spec", async () => {
    const world = await sessionWithSpec("generate_tasks");
    await writeFileIn(world.clone, "docs/specs/outra/_tasks.md", manifestWith({ ids: ["task_01"] }));
    await writeFileIn(world.clone, "README.md", "# x");
    expect(await captured(world, world.sessionId)).toMatchObject({ files: 0, created: 0 });
  });

  it("leaves the spec folder alone in a direct execution route session", async () => {
    const world = await sessionWithSpec("route");
    await world.setup.database.update(taskTerminalSessions).set({ route: "direct_execution" }).where(eq(taskTerminalSessions.id, world.sessionId));
    await writeTaskSet(world.clone);
    expect(await captured(world, world.sessionId)).toMatchObject({ files: 0, created: 0 });
  });
});
