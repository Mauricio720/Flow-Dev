import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { comprehensionSetup } from "./comprehension-support";
import { comprehensionExperiences, comprehensionImages } from "../src/infra/database/schema";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const content = { version: 1 as const, units: [], blocks: [{ id: "image", depth: "overview" as const, title: "Image", unitIds: ["u"], type: "illustration" as const, key: "diagram", purpose: "Explain", scene: "A clear scene" }] };
const report = { requiredUnits: 0, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {} };

describe("ComprehensionWorkerDao settlement", () => {
  it("does not write content when the text claim fence is stale", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const request = await setup.dao.enqueueText(setup.textRequest);
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const claim = await worker.claim({ hostId: "casa:ana", kind: "text" });
    if (!claim) throw new Error("Expected a text claim.");
    expect(await worker.completeText({ ...claim, fence: claim.fence - 1 }, { content, report, agent: "claude", model: "sonnet", effort: "low" })).toBe(false);
    expect((await setup.dao.findById(request.experienceId))?.content).toBeNull();
  });

  it("saves text, opens the experience, and queues each illustration", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const request = await setup.dao.enqueueText(setup.textRequest);
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const claim = await worker.claim({ hostId: "casa:ana", kind: "text" });
    if (!claim) throw new Error("Expected a text claim.");
    expect(await worker.completeText(claim, { content, report, agent: "claude", model: "sonnet", effort: "low" })).toBe(true);
    expect((await setup.dao.findById(request.experienceId))?.content).toEqual(content);
    expect(await setup.dao.findOpening(setup.fixture.ownerId, request.experienceId)).toMatchObject({ sourceType: "project-guide", sourceRef: "cmVm" });
    expect((await setup.dao.latestRequests(request.experienceId)).map((item) => [item.kind, item.illustrationKey, item.state])).toEqual([["illustration", "diagram", "queued"], ["text", null, "ready"]]);
  });

  it("replaces an image with a new id after a valid PNG completes", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const textRequest = await setup.dao.enqueueText(setup.textRequest);
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const textClaim = await worker.claim({ hostId: "casa:ana", kind: "text" });
    if (!textClaim) throw new Error("Expected a text claim.");
    await worker.completeText(textClaim, { content, report, agent: "claude", model: "sonnet", effort: "low" });
    const imageClaim = await worker.claim({ hostId: "casa:ana", kind: "illustration" });
    if (!imageClaim) throw new Error("Expected an illustration claim.");
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 4]);
    expect(await worker.completeIllustration(imageClaim, { altText: "Diagrama", png })).toBe(true);
    const [image] = await setup.fixture.database.select().from(comprehensionImages).where(eq(comprehensionImages.experienceId, textRequest.experienceId));
    expect(image).toMatchObject({ illustrationKey: "diagram", altText: "Diagrama", sizeBytes: 9 });
  });

  it("keeps a ready experience unchanged when a later request fails", async () => {
    const setup = await comprehensionSetup();
    close = setup.close;
    const request = await setup.dao.enqueueText(setup.textRequest);
    await setup.fixture.database.update(comprehensionExperiences).set({ content, report, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, request.experienceId));
    const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database);
    const claim = await worker.claim({ hostId: "casa:ana", kind: "text" });
    if (!claim) throw new Error("Expected a text claim.");
    await worker.fail(claim, "provider_failed");
    expect((await setup.dao.findById(request.experienceId))?.content).toEqual(content);
    expect((await setup.dao.findRequest(request.id))?.reason).toBe("provider_failed");
  });
});
