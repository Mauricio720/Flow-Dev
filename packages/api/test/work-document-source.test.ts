import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, FOLDER, inputOf, requestsOf, saveReport, saveSpec, saveTasks, saveVersion, specInput, SPEC_PATH, SPEC_TEXT, type DocumentWorld } from "./work-document-support";

afterEach(closeTaskFixture);

const LIMIT_BYTES = 200 * 1024;
const PLAN_SKILL = "plano-de-execucao";
const sourceOf = async (world: DocumentWorld, input: ReturnType<typeof inputOf>) => (await world.service.view(world.owner, input)).source;
const setInput = (world: DocumentWorld) => inputOf(world, { kind: "tasks", taskId: world.work.taskId });
const taskInput = (world: DocumentWorld, id: string) => inputOf(world, { kind: "task", taskId: world.work.taskId, id });
const reportInput = (world: DocumentWorld, id: string) => inputOf(world, { kind: "report", taskId: world.work.taskId, id });

describe("work document source", () => {
  it("CA-01 CA-02 resolves the latest stored spec with its title and profile", async () => {
    const world = await documentWorld();
    await saveSpec(world, "# Antiga\n");
    const { artifactId } = await saveSpec(world);
    expect(await sourceOf(world, specInput(world, artifactId))).toMatchObject({ title: SPEC_PATH, profile: { id: "spec" }, files: [{ path: "spec.md", text: SPEC_TEXT }], blocked: null });
  });

  it("CA-01 CA-02 resolves the task set and one task with the task profile", async () => {
    const world = await documentWorld();
    const { tasks } = await saveTasks(world, { task_01: "# Primeira\n", task_02: "# Segunda\n" });
    await saveVersion(world, { path: `${FOLDER}/task_09.md`, skill: "spec-to-tasks", content: "# Fora do conjunto\n" });
    const set = await sourceOf(world, setInput(world));
    expect(set).toMatchObject({ title: `${FOLDER}/_tasks.md`, profile: { id: "task" } });
    expect(set.files.map(({ path }) => path)).toEqual(["_tasks.md", "task_01.md", "task_02.md"]);
    expect(await sourceOf(world, taskInput(world, tasks.task_02!))).toMatchObject({ title: `${FOLDER}/task_02.md`, profile: { id: "task" }, files: [{ path: "task_02.md", text: "# Segunda\n" }] });
  });

  it.each(["review", "qa", "regression"] as const)("CA-01 CA-02 resolves the %s report with its own profile", async (kind) => {
    const world = await documentWorld();
    const { path, versionId } = await saveReport(world, kind, "# Rodada\n");
    expect(await sourceOf(world, reportInput(world, versionId))).toMatchObject({ title: path, profile: { id: kind }, files: [{ path: `${kind}-001.md`, text: "# Rodada\n" }] });
  });

  it("CA-02 blocks a document above 200 KB without creating a request", async () => {
    const world = await documentWorld();
    const { artifactId } = await saveSpec(world, "a".repeat(LIMIT_BYTES + 1));
    const input = specInput(world, artifactId);
    expect(await sourceOf(world, input)).toMatchObject({ blocked: "too_large", files: [] });
    expect(await world.service.ensure(world.owner, input)).toBeNull();
    await expect(world.service.generate(world.owner, input)).rejects.toMatchObject({ reason: "source_too_large" });
    expect(await requestsOf(world)).toEqual([]);
  });

  it("CA-02 accepts a document of exactly 200 KB", async () => {
    const world = await documentWorld();
    const { artifactId } = await saveSpec(world, "a".repeat(LIMIT_BYTES));
    expect(await sourceOf(world, specInput(world, artifactId))).toMatchObject({ blocked: null });
  });

  it("CA-05 ignores versions written by the plan run and follows regenerated tasks", async () => {
    const world = await documentWorld();
    const { tasks } = await saveTasks(world, { task_01: "# Plano\n\n- [ ] Passo\n" });
    const planned = await sourceOf(world, setInput(world));
    await saveTasks(world, { task_01: "# Plano\n\n- [x] Passo\n" }, PLAN_SKILL);
    expect((await sourceOf(world, setInput(world))).files).toEqual(planned.files);
    expect((await sourceOf(world, taskInput(world, tasks.task_01!))).files).toEqual([{ path: "task_01.md", text: "# Plano\n\n- [ ] Passo\n" }]);
    await saveTasks(world, { task_01: "# Plano refeito\n" });
    expect((await sourceOf(world, setInput(world))).files.at(-1)).toEqual({ path: "task_01.md", text: "# Plano refeito\n" });
    expect((await sourceOf(world, taskInput(world, tasks.task_01!))).files).toEqual([{ path: "task_01.md", text: "# Plano refeito\n" }]);
  });
});
