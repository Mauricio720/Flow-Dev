import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { readableExperience } from "../src/application/comprehension/readableExperience";
import type { StoredKnowledge } from "../src/application/database/dao/comprehensionWorkerDao";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { comprehensionSetup } from "./comprehension-support";
import { storedKnowledge } from "./comprehension-knowledge-support";

let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const MINUTE_MS = 60_000;
const knowledge: StoredKnowledge = storedKnowledge("Do this.");

async function claimedText(now = () => new Date()) {
  const setup = await comprehensionSetup();
  close = setup.close;
  const request = await setup.dao.enqueueText(setup.textRequest);
  const worker = new DrizzleComprehensionWorkerDao(setup.fixture.database, now);
  const claim = (await worker.claim({ hostId: "casa:ana", kind: "text" }))!;
  const row = async () => (await setup.fixture.database.select().from(comprehensionRequests).where(eq(comprehensionRequests.id, request.id)))[0]!;
  const experience = async () => (await setup.dao.findById(request.experienceId))!;
  return { ...setup, request, worker, claim, row, experience };
}

describe("ComprehensionWorkerDao stages", () => {
  it("MC V-05i guarda a leitura e passa à composição, e nada grava com fence antigo", async () => {
    const { worker, claim, row } = await claimedText();
    expect([claim.stage, claim.knowledge]).toEqual([null, null]);
    const stale = { ...claim, fence: claim.fence - 1 };
    expect([await worker.beginStage(stale, "reading"), await worker.saveKnowledge(stale, knowledge)]).toEqual([false, false]);
    expect(await row()).toMatchObject({ stage: null, knowledge: null });
    expect(await worker.beginStage(claim, "reading")).toBe(true);
    expect((await row()).stage).toBe("reading");
    expect(await worker.saveKnowledge(claim, knowledge)).toBe(true);
    expect(await row()).toMatchObject({ state: "running", stage: "composing", knowledge });
  });

  it("MC V-05j grava a leitura parcial e a abertura quando não havia conteúdo", async () => {
    const { worker, claim, row, experience, dao, fixture, request } = await claimedText();
    expect(await worker.failComposition({ ...claim, fence: claim.fence - 1 }, "composition_invalid", knowledge)).toBe(false);
    expect((await experience()).content).toBeNull();
    expect(await worker.failComposition(claim, "composition_invalid", knowledge)).toBe(true);
    expect(await row()).toMatchObject({ state: "failed", reason: "composition_invalid", knowledge });
    expect(await experience()).toMatchObject({ contractVersion: 2, content: { version: 2, units: knowledge.units, plan: null, sections: [] }, report: knowledge.report, agent: "claude", model: "sonnet", effort: "low" });
    expect(await dao.findOpening(fixture.ownerId, request.experienceId)).toMatchObject({ sourceType: "project-guide", sourceRef: "cmVm" });
  });

  it("MC V-05j mantém intacta a experiência que já tinha conteúdo", async () => {
    const { worker, claim, experience, dao, fixture, request } = await claimedText();
    const content = { version: 1, units: [], blocks: [] };
    await fixture.database.update(comprehensionExperiences).set({ content, report: {}, agent: "codex", model: "gpt-6.1-sol", effort: "high", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, request.experienceId));
    expect(await worker.failComposition(claim, "composition_invalid", knowledge)).toBe(true);
    expect(await experience()).toMatchObject({ contractVersion: 1, content, report: {}, agent: "codex" });
    expect(await dao.findOpening(fixture.ownerId, request.experienceId)).toBeNull();
  });

  it("MC V-05k encerra o pedido abandonado em composição e deixa a leitura parcial legível", async () => {
    let time = Date.now();
    const { worker, claim, row, experience, dao, fixture, request } = await claimedText(() => new Date(time));
    await worker.saveKnowledge(claim, knowledge);
    time += 12 * MINUTE_MS;
    expect(await worker.sweep()).toBe(1);
    expect(await row()).toMatchObject({ state: "failed", reason: "interrupted", knowledge });
    expect(readableExperience(await experience())).toMatchObject({ origin: "partial", content: { units: [{ statement: "Do this." }], sections: [] } });
    expect(await dao.findOpening(fixture.ownerId, request.experienceId)).toMatchObject({ sourceRef: "cmVm" });
  });
});
