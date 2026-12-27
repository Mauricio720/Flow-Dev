import { afterEach, describe, expect, it } from "vitest";
import { addPublishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { CRITERIA_PATH, documentWorld, inputOf, requestsOf, saveCriteria, type DocumentWorld } from "./work-document-support";

afterEach(closeTaskFixture);

const SECRET = "# Texto que não pode vazar\n";
const refusal = (promise: Promise<unknown>) => promise.then(() => "aceito", (error) => JSON.stringify(error) + error.message);
const criteriaInput = (world: DocumentWorld, id: string) => inputOf(world, { kind: "criteria", taskId: world.work.taskId, id });

describe("access to the documents of the direct execution", () => {
  it("CA-18 CA-19 resolves the latest criteria and generates an older document once, when opened", async () => {
    const world = await documentWorld();
    await saveCriteria(world, "# Antigos\n");
    const { artifactId } = await saveCriteria(world, "# Atuais\n");
    const input = criteriaInput(world, artifactId);
    expect((await world.service.view(world.reader, input)).source).toMatchObject({ title: CRITERIA_PATH, profile: { id: "criteria" }, files: [{ path: "criterios.md", text: "# Atuais\n" }] });
    expect(await world.service.ensure(world.reader, input)).toMatchObject({ state: "queued" });
    await world.service.ensure(world.owner, input);
    expect(await requestsOf(world)).toHaveLength(1);
  });

  it("CA-22 refuses whoever cannot read the work and documents of another work or project, without text", async () => {
    const world = await documentWorld();
    const { artifactId } = await saveCriteria(world, SECRET);
    const input = criteriaInput(world, artifactId);
    const taskId = await addPublishedTask(world.setup);
    const other = await saveCriteria(world, SECRET, { taskId, projectId: world.work.projectId });
    const project = await world.setup.createProject({ githubId: "404", nodeId: "R_404", owner: "acme", name: "other", visibility: "private", archived: false }, "Gamma");
    const { service, stranger, owner } = world;
    const outcomes = await Promise.all([service.view(stranger, input), service.ensure(stranger, input), service.generate(stranger, input), service.view(owner, criteriaInput(world, other.artifactId)), service.view(owner, { ...input, projectId: project.id })].map(refusal));
    for (const outcome of outcomes) {
      expect(outcome).not.toBe("aceito");
      expect(outcome).not.toContain("não pode vazar");
    }
    expect(await requestsOf(world)).toEqual([]);
  });
});
