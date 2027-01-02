import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { mapEntities, taskMapLinks, taskMapProposalRuns } from "../src/infra/database/schema";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { MapProposalReadContextLoader } from "../src/infra/map-reconciliation/mapProposalReadContextLoader";
import { mapSessionReferences } from "../src/infra/map-reconciliation/mapSessionReferences";
import { DrizzleMapDao } from "../src/infra/database/dao/application-map/drizzleMapDao";
import { settleMapProposal } from "../src/application/services/map-reconciliation/mapProposalSettlement";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import type { MapProposalReport } from "../src/application/map-reconciliation/mapProposalReport";
import { MAX_ARTIFACT_BYTES } from "../src/application/terminal/artifactCaptureTrigger";
import { closeTaskFixture } from "./task-api-support";
import { mapReconciliationWorld } from "./map-reconciliation-support";

afterEach(closeTaskFixture);

type Settlement = { setup: Awaited<ReturnType<typeof mapReconciliationWorld>>["setup"]; folder: string; report: MapProposalReport };

async function settleAndConclude({ setup, folder, report }: Settlement) {
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const reconciliation = await dao.ensureForTree({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree", revisionFrom: 3 });
  const run = (await dao.createRun({ reconciliationId: reconciliation.id, linkIds: null, request: "Propor", hostId: "host", agent: "codex", model: "test", effort: null }))!;
  await setup.database.update(taskMapProposalRuns).set({ state: "generating" }).where(eq(taskMapProposalRuns.id, run.id));
  const links = await setup.database.select().from(taskMapLinks).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
  const itemReferences = mapSessionReferences((await new DrizzleMapDao(setup.database).snapshot(setup.project.id))!, links);
  const context = (await new MapProposalReadContextLoader(setup.database).load({ run: { ...run, itemReferences }, folder, report }))!;
  await settleMapProposal({ runId: run.id, reconciliationId: reconciliation.id, report, context: context.scope, previous: [], dao });
  await acceptAll(setup, dao);
  await new MapReconciliationService(dao).conclude({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree", version: reconciliation.version, actorId: setup.ownerId, hostId: "host" });
  return context;
}

async function acceptAll(setup: Settlement["setup"], dao: DrizzleMapReconciliationDao) {
  const service = new MapReconciliationService(dao);
  const record = (await dao.read({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree" }))!;
  for (const proposal of record.proposals.filter((item) => item.outcome !== null)) await service.decide({ taskId: setup.taskId, projectId: setup.project.id, codeTree: "tree", linkId: proposal.linkId, version: proposal.version, decision: "accepted", actorId: setup.ownerId });
}

describe("proposal evidence state", () => {
  it("persists real evidence, removes missing evidence and preserves an unbuilt planned target", async () => {
    const { setup } = await mapReconciliationWorld();
    const folder = await mkdtemp(join(tmpdir(), "map-state-"));
    try {
      await writeFile(join(folder, "real.ts"), "export {};");
      const links = await setup.database.select().from(taskMapLinks).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
      await setup.database.update(mapEntities).set({ state: "planned", codeRefs: [{ path: "real.ts", symbol: null }] }).where(eq(mapEntities.id, links[0]!.entityId!));
      await setup.database.update(mapEntities).set({ state: "identified", codeRefs: [{ path: "missing.ts", symbol: null }] }).where(eq(mapEntities.id, links[1]!.entityId!));
      await setup.database.update(mapEntities).set({ state: "planned" }).where(eq(mapEntities.id, links[2]!.entityId!));
      await setup.database.update(taskMapLinks).set({ operation: "create" }).where(eq(taskMapLinks.id, links[2]!.id));
      const report: MapProposalReport = { notes: [], targets: ["t1", "t2"].map((target) => ({ target, outcome: "changed", explanation: "Atualizar", operations: [{ op: "update_entity", target, set: { technology: "Node", state: "planned" }, clear: [] }] })) };
      const context = await settleAndConclude({ setup, folder, report });
      expect(context.scope.existingFiles).toEqual(["real.ts"]);
      const entities = await setup.database.select().from(mapEntities);
      expect(entities.find((entity) => entity.id === links[0]!.entityId)).toMatchObject({ state: "identified", codeRefs: [{ path: "real.ts", symbol: null }] });
      expect(entities.find((entity) => entity.id === links[1]!.entityId)).toMatchObject({ state: "inferred", codeRefs: [] });
      expect(entities.find((entity) => entity.id === links[2]!.entityId)).toMatchObject({ state: "planned" });
    } finally { await rm(folder, { recursive: true, force: true }); }
  });
  it("accepts other spellings of real files, drops unsafe paths and never duplicates the target", async () => {
    const { setup } = await mapReconciliationWorld();
    const folder = await mkdtemp(join(tmpdir(), "map-state-"));
    try {
      await writeFile(join(folder, "real.ts"), "export {};");
      await writeFile(join(folder, "big.ts"), "x".repeat(MAX_ARTIFACT_BYTES + 1));
      await writeFile(join(folder, "..", `${basename(folder)}.outside.ts`), "secret");
      await symlink(join(folder, "real.ts"), join(folder, "alias.ts"));
      await symlink(join(folder, "..", `${basename(folder)}.outside.ts`), join(folder, "escape.ts"));
      const links = await setup.database.select().from(taskMapLinks).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
      await setup.database.update(mapEntities).set({ state: "planned" }).where(eq(mapEntities.id, links[0]!.entityId!));
      const paths = ["./real.ts", "big.ts", "alias.ts", "escape.ts", `../${basename(folder)}.outside.ts`, join(folder, "real.ts"), "sub/../real.ts", "."];
      const fields = { type: "backend" as const, name: "API", technology: null, responsibility: null, state: null, codeRefs: paths.map((path) => ({ path, symbol: null })) };
      await settleAndConclude({ setup, folder, report: { notes: [], targets: [{ target: "t1", outcome: "created", explanation: "Construída", operations: [{ op: "create_entity", ref: "t1", parent: null, fields }] }, ...["t2", "t3"].map((target) => ({ target, outcome: "unchanged" as const, explanation: "Igual", operations: [] }))] } });
      const entities = await setup.database.select().from(mapEntities);
      expect(entities).toHaveLength(3);
      expect(entities.find((entity) => entity.id === links[0]!.entityId)).toMatchObject({ state: "identified", codeRefs: ["./real.ts", "big.ts", "alias.ts"].map((path) => ({ path, symbol: null })) });
    } finally {
      await rm(`${folder}.outside.ts`, { force: true });
      await rm(folder, { recursive: true, force: true });
    }
  });
});
