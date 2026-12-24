import { afterEach, describe, expect, it } from "vitest";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, dropIllustrationRequests, experienceContent, linkFolder, seedImage } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

describe("ComprehensionService illustration redo", () => {
  it("V-07i lets the opener redo an illustration and preserves the current image", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    await linkFolder(world, world.bruno.userId);
    await linkFolder(world, world.admin.userId);
    await world.service.generate(world.ana, world.input);
    const claim = await completeQueuedText(world, experienceContent("Rode os testes.", ["mapa"]));
    await dropIllustrationRequests(world, claim.experienceId);
    await seedImage(world, claim.experienceId, "mapa");
    const before = (await world.service.view(world.ana, world.input)).experience!.illustrations;
    const redo = { projectId: world.project.id, experienceId: claim.experienceId, key: "mapa" };
    expect(await world.service.redoIllustration(world.ana, redo)).toMatchObject({ kind: "illustration", state: "queued" });
    expect((await world.service.view(world.ana, world.input)).experience!.illustrations).toMatchObject([{ key: "mapa", imageId: before[0]!.imageId, request: { state: "queued" } }]);
    await expect(world.service.redoIllustration(world.bruno, redo)).rejects.toMatchObject({ reason: "experience_forbidden" });
    await expect(world.service.redoIllustration(world.ana, { ...redo, key: "inexistente" })).rejects.toMatchObject({ reason: "experience_forbidden" });
  });
});
