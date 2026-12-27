import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ComprehensionController } from "../src/controllers/comprehensionController";
import { ComprehensionImageController } from "../src/controllers/comprehensionImageController";
import { createProjectAccess } from "../src/infra/comprehensionComposition";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleComprehensionImageDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionImageDao";
import { comprehensionExperiences, comprehensionRequests, projectAssignments } from "../src/infra/database/schema";
import { createWorkDocumentSource } from "../src/infra/workDocumentComposition";
import { createComprehensionRouter } from "../src/routers/comprehension";
import { ComprehensionRegistry } from "../src/application/comprehension/comprehensionRegistry";
import { seedImage } from "./comprehension-service-support";
import { contentOf } from "./comprehension-knowledge-support";
import { addPublishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, inputOf, requestsOf, saveSpec, saveVersion, specInput, SPEC_TEXT, type DocumentWorld } from "./work-document-support";

afterEach(closeTaskFixture);

const SECRET_TEXT = "# Outra\n\nTexto que não pode vazar.\n";
const callerOf = (world: DocumentWorld, { userId }: { userId: string }) => createComprehensionRouter(new ComprehensionController(world.service)).createCaller({ principal: { userId, sessionId: "s" }, requestId: "work-documents" } as never);
const refused = (promise: Promise<unknown>) => promise.then(() => ({ code: "OK", body: "" }), (error) => ({ code: error.code as string, body: JSON.stringify(error) + error.message }));

async function fail(world: DocumentWorld) {
  await world.database.update(comprehensionRequests).set({ state: "failed", reason: "timeout", finishedAt: new Date() });
}

describe("work document access", () => {
  it("CA-10 lets whoever reads the work see, start and retry the experience", async () => {
    const world = await documentWorld();
    const input = specInput(world, (await saveSpec(world)).artifactId);
    const caller = callerOf(world, world.reader);
    expect(await caller.view(input)).toMatchObject({ state: "none", source: { files: [{ text: SPEC_TEXT }] } });
    expect(await caller.ensure(input)).toMatchObject({ state: "queued" });
    await fail(world);
    expect(await caller.view(input)).toMatchObject({ state: "failed", request: { reason: "timeout" } });
    expect(await caller.generate(input)).toMatchObject({ state: "queued" });
    expect((await requestsOf(world)).map(({ requestedBy }) => requestedBy)).toEqual([world.reader.userId, world.reader.userId]);
  });

  it("CA-10 refuses whoever cannot read the work, without any text", async () => {
    const world = await documentWorld();
    const input = specInput(world, (await saveSpec(world, SECRET_TEXT)).artifactId);
    const caller = callerOf(world, world.stranger);
    for (const outcome of [await refused(caller.view(input)), await refused(caller.ensure(input)), await refused(caller.generate(input))]) {
      expect(outcome.code).toBe("NOT_FOUND");
      expect(outcome.body).not.toContain("não pode vazar");
    }
    expect(await requestsOf(world)).toEqual([]);
  });

  it("CA-10 refuses documents of another work, another project and other kinds", async () => {
    const world = await documentWorld();
    const { taskId, projectId } = world.work;
    const otherTask = await addPublishedTask(world.setup);
    const otherProject = await world.setup.createProject({ githubId: "404", nodeId: "R_404", owner: "acme", name: "other", visibility: "private", archived: false }, "Gamma");
    const other = await saveSpec(world, SECRET_TEXT, { taskId: otherTask, projectId });
    const own = await saveSpec(world);
    const secret = await saveVersion(world, { path: "docs/notas.md", skill: "spec-writer", content: SECRET_TEXT });
    const readsEverything = createWorkDocumentSource(world.database, { requireRead: async () => ({}) as never });
    await expect(readsEverything.resolve(world.owner, { projectId: otherProject.id, ref: specInput(world, own.artifactId).ref })).rejects.toMatchObject({ reason: "task_unavailable" });
    const attempts = [
      specInput(world, other.artifactId),
      inputOf(world, { kind: "task", taskId, id: own.artifactId }),
      inputOf(world, { kind: "criteria", taskId, id: secret.artifactId }),
      inputOf(world, { kind: "report", taskId, id: secret.versionId }),
      { ...specInput(world, own.artifactId), ref: "spec:invalido" },
    ];
    for (const input of attempts) {
      const outcome = await refused(callerOf(world, world.owner).view(input));
      expect(outcome.code, input.ref).toBe("NOT_FOUND");
      expect(outcome.body).not.toContain("não pode vazar");
    }
  });

  it("CA-10 stops serving illustrations and redraws when the person no longer reads the work", async () => {
    const world = await documentWorld();
    const input = specInput(world, (await saveSpec(world)).artifactId);
    await world.service.ensure(world.reader, input);
    const [request] = await requestsOf(world);
    await world.database.update(comprehensionExperiences).set({ content: contentOf("Rode.", ["mapa"]), report: { requiredUnits: 1 }, contractVersion: 2, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() });
    await world.database.update(comprehensionRequests).set({ state: "ready" });
    await world.service.view(world.reader, input);
    const image = await seedImage(world as never, request!.experienceId, "mapa");
    const registry = new ComprehensionRegistry([world.source], []);
    const images = new ComprehensionImageController({ images: new DrizzleComprehensionImageDao(world.database), openings: new DrizzleComprehensionDao(world.database), projects: createProjectAccess(world.database), registry });
    const reader = { ...world.reader, sessionId: "s" };
    expect((await images.read(reader, image.id)).content).toEqual(image.bytes);
    await world.database.delete(projectAssignments).where(eq(projectAssignments.userId, world.reader.userId));
    await expect(images.read(reader, image.id)).rejects.toMatchObject({ reason: "experience_forbidden" });
    await expect(world.service.redoIllustration(world.reader, { projectId: world.project.id, experienceId: request!.experienceId, key: "mapa" })).rejects.toThrow();
  });
});
