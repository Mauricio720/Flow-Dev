import { utimes } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { manifestWith } from "../src/application/services/tasks-set/manifestFixture";
import { taskFileWith } from "../src/application/services/tasks-set/taskFileFixture";
import { captured, versionsByPath, writeFileIn } from "./artifact-capture-support";
import { closeTaskFixture } from "./task-api-support";
import { openedSession } from "./terminal-event-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const FOLDER = "docs/specs/central";
const SPEC = `${FOLDER}/spec.md`;
const MANIFEST = `${FOLDER}/_tasks.md`;
const TASK_ONE = `${FOLDER}/task_01.md`;
const BEFORE_SESSION = new Date("2026-01-01T00:00:00Z");

async function prdSession() {
  const world = await openedSession();
  await world.setup.database.update(taskTerminalSessions).set({ purpose: "route", route: "prd" }).where(eq(taskTerminalSessions.id, world.sessionId));
  return world;
}

describe("capture of spec files written by shell in a PRD or tech spec session", () => {
  it("captures the spec and the task set the agent wrote without the edit tool, once per content", async () => {
    const world = await prdSession();
    await writeFileIn(world.clone, SPEC, "# Spec");
    await writeFileIn(world.clone, MANIFEST, manifestWith({ ids: ["task_01"] }));
    await writeFileIn(world.clone, TASK_ONE, taskFileWith({ status: "pending", minis: [false] }));
    expect(await captured(world, world.sessionId)).toEqual({ files: 3, created: 3, failures: 0 });
    expect(await captured(world, world.sessionId)).toEqual({ files: 0, created: 0, failures: 0 });
    const versions = await versionsByPath(world);
    expect([versions[SPEC]?.[0]?.skill, versions[MANIFEST]?.[0]?.skill, versions[TASK_ONE]?.[0]?.skill]).toEqual(["spec-writer", "spec-to-tasks", "spec-to-tasks"]);
  });

  it("records a new version when the agent rewrites the spec by shell", async () => {
    const world = await prdSession();
    await writeFileIn(world.clone, SPEC, "# Spec");
    await captured(world, world.sessionId);
    await writeFileIn(world.clone, SPEC, "# Spec revisada");
    expect(await captured(world, world.sessionId)).toMatchObject({ created: 1 });
    expect((await versionsByPath(world))[SPEC]?.map((version) => version.version)).toEqual([1, 2]);
  });

  it("ignores other Markdown files and spec files left from before the session", async () => {
    const world = await prdSession();
    await writeFileIn(world.clone, "docs/notas.md", "# Notas");
    await writeFileIn(world.clone, "docs/specs/antiga/spec.md", "# Antiga");
    await utimes(join(world.clone, "docs/specs/antiga/spec.md"), BEFORE_SESSION, BEFORE_SESSION);
    expect(await captured(world, world.sessionId)).toMatchObject({ files: 0, created: 0 });
  });
});
