import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { comprehensionRequests, projectAgentSettings } from "../src/infra/database/schema";
import { closeComprehensionWorld, completeQueuedText, comprehensionWorld, dropIllustrationRequests, experienceContent, linkFolder, putFile, removeFile, seedImage, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

const TOO_LARGE_BYTES = 200 * 1024 + 1;
const CREATED = new Date("2026-12-24T12:00:00.000Z");

const stored = (world: ComprehensionWorld) => world.database.select().from(comprehensionRequests);

async function withPeople(world: ComprehensionWorld) {
  await linkFolder(world, world.ana.userId);
  await linkFolder(world, world.bruno.userId);
  await linkFolder(world, world.admin.userId, { [SKILL_PATH]: `${SKILL_TEXT}\nOutra versão.\n` });
}

describe("ComprehensionService requests", () => {
  it("V-05l records the text read when Gerar is clicked, not the one seen when the item was opened", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    await world.service.view(world.ana, world.input);
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nTexto novo.\n`);
    const request = await world.service.generate(world.ana, world.input);
    const claim = await completeQueuedText(world);
    expect(claim).toMatchObject({ requestId: request.id, files: [{ path: "SKILL.md", text: `${SKILL_TEXT}\nTexto novo.\n` }] });
  });

  it("V-05m answers a double click and another person's request with the same request", async () => {
    const world = await comprehensionWorld();
    await withPeople(world);
    const [first, second] = await Promise.all([world.service.generate(world.ana, world.input), world.service.generate(world.ana, world.input)]);
    const third = await world.service.generate(world.bruno, world.input);
    expect([second.id, third.id]).toEqual([first.id, first.id]);
    expect(await stored(world)).toHaveLength(1);
  });

  it("V-05n refuses a deleted, empty or oversized source without recording a request", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    await putFile(folder, SKILL_PATH, "");
    await expect(world.service.generate(world.ana, world.input)).rejects.toMatchObject({ reason: "source_empty" });
    await putFile(folder, SKILL_PATH, "a".repeat(TOO_LARGE_BYTES));
    await expect(world.service.generate(world.ana, world.input)).rejects.toMatchObject({ reason: "source_too_large" });
    await removeFile(folder, SKILL_PATH);
    await expect(world.service.generate(world.ana, world.input)).rejects.toMatchObject({ reason: "source_missing" });
    expect(await stored(world)).toEqual([]);
  });

  it("V-05o refuses a saved model that left the catalog", async () => {
    const world = await comprehensionWorld();
    await linkFolder(world, world.ana.userId);
    await world.database.insert(projectAgentSettings).values({ projectId: world.project.id, agent: "skill_human", provider: "codex", model: "gpt-retired", effort: "low", updatedBy: world.admin.userId });
    await expect(world.service.generate(world.ana, world.input)).rejects.toMatchObject({ reason: "agent_settings_invalid" });
    expect(await stored(world)).toEqual([]);
  });

  it("V-05p cancels a queued request for who asked or who has the same source, and nobody else", async () => {
    const world = await comprehensionWorld();
    await withPeople(world);
    const mine = await world.service.generate(world.ana, world.input);
    await expect(world.service.cancel(world.admin, { ...world.input, requestId: mine.id })).rejects.toMatchObject({ reason: "experience_forbidden" });
    expect(await world.service.cancel(world.ana, { ...world.input, requestId: mine.id })).toMatchObject({ id: mine.id, state: "cancelled" });
    const next = await world.service.generate(world.ana, world.input);
    expect(await world.service.cancel(world.bruno, { ...world.input, requestId: next.id })).toMatchObject({ state: "cancelled" });
    expect((await world.service.view(world.ana, world.input))).toMatchObject({ state: "none", request: null });
    const running = await world.service.generate(world.ana, world.input);
    await world.database.update(comprehensionRequests).set({ state: "running" }).where(eq(comprehensionRequests.id, running.id));
    await expect(world.service.cancel(world.ana, { ...world.input, requestId: running.id })).rejects.toMatchObject({ reason: "request_not_queued" });
  });

  it("V-05q warns that the machine's service may be stopped only after two minutes without another run", async () => {
    let elapsed = 0;
    const world = await comprehensionWorld({ now: () => new Date(CREATED.getTime() + elapsed) });
    const folder = await linkFolder(world, world.ana.userId);
    const request = await world.service.generate(world.ana, world.input);
    await world.database.update(comprehensionRequests).set({ createdAt: CREATED }).where(eq(comprehensionRequests.id, request.id));
    const stalled = async () => (await world.service.view(world.ana, world.input)).request?.stalledMachine;
    elapsed = 119_000;
    expect(await stalled()).toBeNull();
    elapsed = 121_000;
    expect(await stalled()).toBe("notebook");
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}\nOutro item em execução.\n`);
    const other = await world.service.generate(world.ana, world.input);
    await world.database.update(comprehensionRequests).set({ state: "running", leaseUntil: new Date(CREATED.getTime() + 180_000) }).where(eq(comprehensionRequests.id, other.id));
    await putFile(folder, SKILL_PATH, SKILL_TEXT);
    expect(await stalled()).toBeNull();
  });

});
