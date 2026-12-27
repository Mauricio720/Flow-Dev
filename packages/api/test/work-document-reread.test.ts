import { afterEach, describe, expect, it } from "vitest";
import type { StoredKnowledge } from "../src/application/database/dao/comprehensionWorkerDao";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { readingUnit, steppedCompositionOf, storedKnowledge } from "./comprehension-knowledge-support";
import { agentHome, answer, cleanAgentHomes, script, stageCalls, textWorker } from "./comprehension-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, requestsOf, saveSpec, specInput } from "./work-document-support";

afterEach(async () => { await closeTaskFixture(); await cleanAgentHomes(); });

const PENDING = "Falta decidir o prazo.";
const evidence = [{ path: "spec.md", excerpt: "Sempre rode os testes." }];
const pendingUnit = { ...readingUnit(PENDING, ""), evidence, role: "pending" };
const reading = [answer({ units: [pendingUnit] })];
const refused = answer({ plan: null, sections: [] });
const OLD: StoredKnowledge = { ...storedKnowledge(PENDING), units: [{ ...pendingUnit, role: null }] };

function pendingComposition() {
  const base = steppedCompositionOf(PENDING, ["change", "screens", "rules", "coverage"]);
  const module = { ...base.sections[0]!.modules[0]!, id: "m2" };
  const summary = { text: PENDING, unitIds: ["u1"] };
  return answer({ ...base, sections: [...base.sections, { ...base.sections[0]!, id: "pending", modules: [module] }], steps: [...base.steps, { id: "pending", empty: false, summary }] });
}

const wrongThenRight = [answer(steppedCompositionOf(PENDING)), pendingComposition()];

async function failedDocument(scenario: { reading: unknown[]; composing: unknown[] }) {
  const world = await documentWorld();
  const input = specInput(world, (await saveSpec(world)).artifactId);
  await world.service.ensure(world.owner, input);
  const { units, report } = OLD;
  await world.database.update(comprehensionRequests).set({ state: "failed", reason: "composition_invalid", stage: "composing", knowledge: OLD, finishedAt: new Date() });
  await world.database.update(comprehensionExperiences).set({ content: { version: 2, units, plan: null, sections: [] }, report, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() });
  const home = await agentHome({ claude: scenario });
  const pendingStep = async () => (await world.service.view(world.reader, input)).experience?.content?.steps?.find(({ id }) => id === "pending");
  return { world, input, home, pendingStep, worker: textWorker(world as never, home) };
}

describe("retry after a reading made before the steps", () => {
  it("CA-10 reads the document again and refuses to call the pending step empty", async () => {
    const { world, input, home, pendingStep, worker } = await failedDocument({ reading, composing: wrongThenRight });
    await world.service.generate(world.reader, input);
    await worker.tick();
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "ready", experience: { origin: "composed" } });
    expect(await pendingStep()).toMatchObject({ empty: null, summary: { text: PENDING } });
    expect([await stageCalls(home, "reading"), await stageCalls(home, "composing")]).toEqual([1, 2]);
  });

  it("CA-10 also reads again a request that was already queued with the old reading", async () => {
    const { world, home, pendingStep, worker } = await failedDocument({ reading, composing: wrongThenRight });
    await world.database.update(comprehensionRequests).set({ state: "queued", reason: null, finishedAt: null });
    await worker.tick();
    expect(await pendingStep()).toMatchObject({ empty: null });
    expect(await stageCalls(home, "reading")).toBe(1);
  });

  it("CA-11 keeps the partial reading when the new reading fails and reads again on the next try", async () => {
    const { world, input, home, pendingStep, worker } = await failedDocument({ reading: [{ mode: "fail" }], composing: [] });
    await world.service.generate(world.reader, input);
    await worker.tick();
    await worker.tick();
    expect(await world.service.view(world.reader, input)).toMatchObject({ request: { state: "failed", reason: "provider_failed" }, experience: { origin: "partial", content: { units: [{ statement: PENDING }] } } });
    await script(home, { claude: { reading: [...Array(await stageCalls(home, "reading")).fill(refused), ...reading], composing: wrongThenRight } });
    await world.service.generate(world.reader, input);
    await worker.tick();
    expect(await pendingStep()).toMatchObject({ empty: null });
  });

  it("CA-11 reuses the reading made with the current subjects when only the explanation failed", async () => {
    const { world, input, home, pendingStep, worker } = await failedDocument({ reading, composing: [refused, refused, refused, refused, pendingComposition()] });
    await world.service.generate(world.reader, input);
    await worker.tick();
    await worker.tick();
    expect((await requestsOf(world)).at(-1)).toMatchObject({ state: "failed", reason: "composition_invalid" });
    await world.service.generate(world.reader, input);
    await worker.tick();
    expect(await pendingStep()).toMatchObject({ empty: null });
    expect([await stageCalls(home, "reading"), await stageCalls(home, "composing")]).toEqual([1, 5]);
  });
});
