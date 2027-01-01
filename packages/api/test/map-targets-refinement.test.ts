import { afterEach, describe, expect, it } from "vitest";
import { taskDraftRevisions, taskOperations, tasks } from "../src/infra/database/schema";
import { closeTaskFixture, draft, seedTask, taskFixture } from "./task-api-support";

afterEach(closeTaskFixture);

const mapTarget = { kind: "entity", itemId: "00000000-0000-4000-8000-000000000097", operation: "change", intent: "Alterar API", baseRevision: 12, name: "API", type: "backend" };

async function seedRefinement(setup: Awaited<ReturnType<typeof taskFixture>>, currentDraft: unknown, proposedDraft: unknown) {
  await seedTask(setup, { canonicalDraft: currentDraft });
  await setup.database.insert(taskOperations).values({ id: setup.proposalId, taskId: setup.taskId, kind: "generate", state: "succeeded", initiatedSessionId: setup.sessionId, baseTaskVersion: 7, baseRevisionId: setup.revisionId, result: proposedDraft, proposalResolution: "pending" });
  await setup.database.insert(taskDraftRevisions).values({ taskId: setup.taskId, revisionNumber: 8, parentRevisionId: setup.revisionId, operationId: setup.proposalId, canonicalDraft: proposedDraft, createdByUserId: setup.ownerId });
  await setup.database.update(tasks).set({ pendingProposalOperationId: setup.proposalId }).where((await import("drizzle-orm")).eq(tasks.id, setup.taskId));
}

describe("map target refinement field", () => {
  it("applies mapTargets when the refinement field is selected", async () => {
    const setup = await taskFixture();
    await seedRefinement(setup, draft, { ...draft, mapTargets: [mapTarget] });
    const result = await setup.caller.resolveRefinement({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, proposalOperationId: setup.proposalId, decision: "apply", selectedPaths: ["mapTargets"] });
    expect(result.revision?.canonicalDraft).toMatchObject({ mapTargets: [mapTarget] });
  });

  it("V-03h keeps current mapTargets when only another field is applied", async () => {
    const setup = await taskFixture();
    const current = { ...draft, mapTargets: [mapTarget] };
    await seedRefinement(setup, current, { ...draft, title: "Sugestão", mapTargets: [] });
    const applied = await setup.caller.resolveRefinement({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, proposalOperationId: setup.proposalId, decision: "apply", selectedPaths: ["title"] });
    expect(applied.revision?.canonicalDraft).toMatchObject({ title: "Sugestão", mapTargets: [mapTarget] });
  });

  it("V-03g applies the eight generated fields and the proposed targets prevail", async () => {
    const setup = await taskFixture();
    const replaced = { ...mapTarget, itemId: "00000000-0000-4000-8000-000000000098", intent: "Alterar banco", name: "Banco", type: "database" };
    const source = { type: "project-file", path: "src/cart.ts", line: 3, repository: null, issueNumber: null, url: null };
    const generated = { title: "Novo título", context: "Novo contexto", objective: "Novo objetivo", constraints: ["Nova restrição"], relevantContext: [{ statement: "Novo trecho", source }], productConsiderations: ["Nova consideração"], references: [source], mapTargets: [mapTarget] };
    await seedRefinement(setup, { ...draft, mapTargets: [replaced] }, { ...draft, ...generated });
    const applied = await setup.caller.resolveRefinement({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, proposalOperationId: setup.proposalId, decision: "apply", selectedPaths: Object.keys(generated) });
    expect(Object.keys(generated)).toHaveLength(8);
    expect(applied.revision?.canonicalDraft).toMatchObject(generated);
    expect(applied.revision?.canonicalDraft.mapTargets).toEqual([mapTarget]);
  });

  it("V-03h leaves current mapTargets intact when the refinement is discarded", async () => {
    const setup = await taskFixture();
    await seedRefinement(setup, { ...draft, mapTargets: [mapTarget] }, { ...draft, mapTargets: [] });
    const discarded = await setup.caller.resolveRefinement({ projectId: setup.project.id, taskId: setup.taskId, requestKey: crypto.randomUUID(), expectedVersion: 7, proposalOperationId: setup.proposalId, decision: "discard", selectedPaths: [] });
    expect(discarded).toEqual({ revision: null, version: 8 });
    const current = await setup.taskDao.currentRevision(setup.taskId);
    expect(current?.id).toBe(setup.revisionId);
    expect(current?.canonicalDraft).toMatchObject({ mapTargets: [mapTarget] });
  });
});
