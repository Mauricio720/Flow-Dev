import { afterEach, describe, expect, it } from "vitest";
import { comprehensionRequests } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, FOLDER, inputOf, requestsOf, saveSpec, saveTasks, saveVersion, specInput } from "./work-document-support";

afterEach(closeTaskFixture);

describe("opening a work document", () => {
  it("CA-07 asks once even when two people open it at the same time", async () => {
    const world = await documentWorld();
    const input = specInput(world, (await saveSpec(world)).artifactId);
    expect(await requestsOf(world)).toEqual([]);
    await Promise.all([world.service.ensure(world.owner, input), world.service.ensure(world.reader, input)]);
    expect(await world.service.ensure(world.owner, input)).toBeNull();
    expect((await requestsOf(world)).map(({ state }) => state)).toEqual(["queued"]);
  });

  it("CA-07 does not ask again after a failure", async () => {
    const world = await documentWorld();
    const input = specInput(world, (await saveSpec(world)).artifactId);
    await world.service.ensure(world.owner, input);
    await world.database.update(comprehensionRequests).set({ state: "failed", reason: "timeout" });
    expect(await world.service.ensure(world.reader, input)).toBeNull();
    expect((await requestsOf(world)).map(({ state }) => state)).toEqual(["failed"]);
  });

  it("CA-07 asks for each opened task and for nothing else", async () => {
    const world = await documentWorld();
    const { tasks } = await saveTasks(world, { task_01: "# Primeira\n", task_02: "# Segunda\n" });
    const input = inputOf(world, { kind: "task", taskId: world.work.taskId, id: tasks.task_01! });
    await world.service.ensure(world.owner, input);
    expect((await requestsOf(world)).map(({ sourceRef }) => sourceRef)).toEqual([input.ref]);
  });

  it("CA-07 asks for an opened task when the set cannot be read, and refuses the set and other files", async () => {
    const world = await documentWorld();
    const { taskId } = world.work;
    const skill = "spec-to-tasks";
    const manifest = await saveVersion(world, { path: `${FOLDER}/_tasks.md`, skill, content: "# Sem grafo\n" });
    const task = await saveVersion(world, { path: `${FOLDER}/task_01.md`, skill, content: "# Primeira\n" });
    const other = await saveVersion(world, { path: `${FOLDER}/task_001.md`, skill, content: "# Outra\n" });
    const input = inputOf(world, { kind: "task", taskId, id: task.artifactId });
    expect(await world.service.ensure(world.reader, input)).toMatchObject({ state: "queued" });
    const refused = [inputOf(world, { kind: "tasks", taskId }), ...[manifest, other].map(({ artifactId }) => inputOf(world, { kind: "task", taskId, id: artifactId }))];
    for (const document of refused) await expect(world.service.ensure(world.reader, document)).rejects.toMatchObject({ reason: "document_unavailable" });
    expect((await requestsOf(world)).map(({ sourceRef }) => sourceRef)).toEqual([input.ref]);
  });

  it("CA-01 refuses the automatic generation for the Skill Human menu", async () => {
    const world = await documentWorld();
    await expect(world.service.ensure(world.owner, { projectId: world.project.id, sourceType: "project-guide", ref: "x" })).rejects.toMatchObject({ reason: "source_unknown" });
  });
});
