import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import type { ExperienceContentV2 } from "../src/application/comprehension/contract/content";
import { comprehensionExperiences, comprehensionRequests } from "../src/infra/database/schema";
import { contentOf } from "./comprehension-knowledge-support";
import { closeTaskFixture } from "./task-api-support";
import { documentWorld, requestsOf, saveSpec, specInput, SPEC_TEXT, type DocumentWorld } from "./work-document-support";

afterEach(closeTaskFixture);

const NEW_TEXT = `${SPEC_TEXT}\nLinha nova.\n`;
const PARTIAL: ExperienceContentV2 = { ...contentOf("Parcial."), plan: null, sections: [] };

async function settle(world: DocumentWorld, content: ExperienceContentV2, outcome: { state: string; reason?: string }) {
  const request = (await requestsOf(world)).at(-1)!;
  await world.database.update(comprehensionExperiences).set({ content, report: { requiredUnits: 1 }, contractVersion: 2, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, request.experienceId));
  await world.database.update(comprehensionRequests).set(outcome).where(eq(comprehensionRequests.id, request.id));
}

async function newVersionWorld() {
  const world = await documentWorld();
  const input = specInput(world, (await saveSpec(world)).artifactId);
  await world.service.ensure(world.owner, input);
  await settle(world, contentOf("Experiência anterior."), { state: "ready" });
  await saveSpec(world, NEW_TEXT);
  await world.service.ensure(world.owner, input);
  return { world, input };
}

describe("experience of a new document version", () => {
  it("CA-13 shows the previous one as changed to a person who never opened it", async () => {
    const { world, input } = await newVersionWorld();
    const view = await world.service.view(world.reader, input);
    expect(view).toMatchObject({ state: "outdated", request: { state: "queued" }, experience: { outdated: true, files: [{ text: SPEC_TEXT }], content: { units: [{ statement: "Experiência anterior." }] } } });
    expect(view.source.files).toEqual([{ path: "spec.md", text: NEW_TEXT }]);
  });

  it("CA-13 keeps the previous one when the new version fails halfway", async () => {
    const { world, input } = await newVersionWorld();
    await settle(world, PARTIAL, { state: "failed", reason: "composition_invalid" });
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "outdated", request: { reason: "composition_invalid" }, experience: { content: { units: [{ statement: "Experiência anterior." }] } } });
  });

  it("CA-13 replaces the previous one when the new version is ready", async () => {
    const { world, input } = await newVersionWorld();
    await settle(world, contentOf("Experiência nova."), { state: "ready" });
    expect(await world.service.view(world.reader, input)).toMatchObject({ state: "ready", experience: { outdated: false, content: { units: [{ statement: "Experiência nova." }] } } });
  });
});
