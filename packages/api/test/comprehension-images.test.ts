import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ComprehensionImageController } from "../src/controllers/comprehensionImageController";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleComprehensionImageDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionImageDao";
import { createComprehensionRegistry, createProjectAccess } from "../src/infra/comprehensionComposition";
import { projectAssignments } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, dropIllustrationRequests, experienceContent, HOST_ID, linkFolder, putFile, seedImage, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

const controllerOf = (world: ComprehensionWorld) => new ComprehensionImageController({ images: new DrizzleComprehensionImageDao(world.database), openings: new DrizzleComprehensionDao(world.database), projects: createProjectAccess(world.database), registry: createComprehensionRegistry(world.database, HOST_ID) });
const reader = (actor: { userId: string }) => ({ ...actor, sessionId: "session" });

async function drawnExperience(world: ComprehensionWorld) {
  await world.service.generate(world.ana, world.input);
  const claim = await completeQueuedText(world, experienceContent("Rode os testes.", ["mapa"]));
  await dropIllustrationRequests(world, claim.experienceId);
  return seedImage(world, claim.experienceId, "mapa");
}

describe("ComprehensionImageController", () => {
  it("V-06g serves the PNG only to who opened the experience and still has the project", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    const image = await drawnExperience(world);
    const controller = controllerOf(world);
    const served = await controller.read(reader(world.ana), image.id);
    expect([served.contentType, [...served.content]]).toEqual(["image/png", [...image.bytes]]);
    await expect(controller.read(reader(world.bruno), image.id)).rejects.toMatchObject({ reason: "experience_forbidden" });
    await expect(controller.read(world.ana, image.id)).rejects.toMatchObject({ reason: "session_required" });
    await world.database.delete(projectAssignments).where(eq(projectAssignments.userId, world.ana.userId));
    const outsider = world.ana;
    await expect(controller.read(reader(outsider), image.id)).rejects.toMatchObject({ reason: "experience_forbidden" });
  });

  it("V-06h refuses the previous image once another experience is the last one opened", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    const previous = await drawnExperience(world);
    await world.service.view(world.ana, world.input);
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nMudou.\n`);
    const current = await drawnExperience(world);
    const controller = controllerOf(world);
    await expect(controller.read(reader(world.ana), previous.id)).rejects.toMatchObject({ reason: "experience_forbidden" });
    expect((await controller.read(reader(world.ana), current.id)).contentType).toBe("image/png");
  });
});
