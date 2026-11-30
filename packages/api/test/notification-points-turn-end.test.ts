import { afterEach, describe, expect, it } from "vitest";
import { taskAcceptanceCriteria, taskArtifacts, taskPlanningDecisions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { editOf, openedSession } from "./terminal-event-support";
import { editWithSkill, writeFileIn } from "./artifact-capture-support";
import { recordedDeliveries } from "./support/notificationPoints";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const SPEC = "docs/specs/login/spec.md";
const MANIFEST = "docs/specs/login/_tasks.md";
const CRITERIA = "docs/specs/login/criterios.md";
type World = Awaited<ReturnType<typeof openedSession>>;

const occurrences = async (world: World) => (await recordedDeliveries(world.setup.database)).map((row) => [row.kind, row.occurrenceKey]);

async function approveCriteria(world: World) {
  const database = world.setup.database;
  const [artifact] = await database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: CRITERIA }).returning();
  const [decision] = await database.select().from(taskPlanningDecisions);
  await database.insert(taskAcceptanceCriteria).values({ taskId: world.setup.taskId, planningDecisionId: decision!.id, sessionId: world.sessionId, path: CRITERIA, artifactId: artifact!.id, artifactVersion: 1, status: "approved", decidedByUserId: world.setup.ownerId, decidedAt: new Date(Date.now() - 60_000), decisionRequestKey: crypto.randomUUID() });
}

describe("turn end notification points", () => {
  it("V-06d records EV-06 for each new spec version captured at the end of a turn", async () => {
    const world = await openedSession();
    await writeFileIn(world.clone, SPEC, "# Spec v1");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-writer", path: SPEC });
    await world.controller.capture(world.sessionId, "stop");
    expect(await occurrences(world)).toEqual([["EV-06", `EV-06:${world.setup.taskId}:${world.sessionId}:${SPEC}:v1`]]);
    await writeFileIn(world.clone, SPEC, "# Spec v2");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-writer", path: SPEC });
    await world.controller.capture(world.sessionId, "stop");
    expect((await occurrences(world)).map(([, key]) => key).sort()).toEqual([`EV-06:${world.setup.taskId}:${world.sessionId}:${SPEC}:v1`, `EV-06:${world.setup.taskId}:${world.sessionId}:${SPEC}:v2`]);
  });

  it("V-06e records EV-07 for a new tasks manifest version and ignores the individual task files", async () => {
    const world = await openedSession();
    await writeFileIn(world.clone, "docs/specs/login/task_01.md", "# Tarefa 1");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-to-tasks", path: "docs/specs/login/task_01.md" });
    await world.controller.capture(world.sessionId, "stop");
    expect(await occurrences(world)).toEqual([]);
    await writeFileIn(world.clone, MANIFEST, "# Tarefas");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-to-tasks", path: MANIFEST });
    await world.controller.capture(world.sessionId, "stop");
    expect(await occurrences(world)).toEqual([["EV-07", `EV-07:${world.setup.taskId}:${world.sessionId}:${MANIFEST}:v1`]]);
  });

  it("V-06f records EV-09 at the first turn end after approved criteria with a file edit, once per session", async () => {
    const world = await openedSession();
    await approveCriteria(world);
    await writeFileIn(world.clone, "src/app.ts", "export {}");
    await world.send(editOf(world.clone, "src/app.ts"));
    await world.controller.capture(world.sessionId, "stop");
    const expected = [["EV-09", `EV-09:${world.setup.taskId}:${world.sessionId}`]];
    expect(await occurrences(world)).toEqual(expected);
    await world.send(editOf(world.clone, "src/app.ts"));
    await world.controller.capture(world.sessionId, "stop");
    expect(await occurrences(world)).toEqual(expected);
  });

  it("V-06h records nothing when the turn ends without a new capture or direct execution edit", async () => {
    const world = await openedSession();
    await writeFileIn(world.clone, SPEC, "# Spec v1");
    await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-writer", path: SPEC });
    await world.controller.capture(world.sessionId, "stop");
    const [first] = await recordedDeliveries(world.setup.database);
    await world.controller.capture(world.sessionId, "stop");
    expect(await recordedDeliveries(world.setup.database)).toEqual([first]);
    const direct = await openedSession();
    await direct.controller.capture(direct.sessionId, "stop");
    await writeFileIn(direct.clone, "src/app.ts", "export {}");
    await direct.send(editOf(direct.clone, "src/app.ts"));
    await direct.controller.capture(direct.sessionId, "stop");
    expect((await recordedDeliveries(direct.setup.database)).filter((row) => row.kind === "EV-09")).toEqual([]);
  });
});
