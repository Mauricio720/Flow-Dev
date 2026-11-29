import { afterEach, describe, expect, it } from "vitest";
import { taskArtifactVersions, taskArtifacts } from "../src/infra/database/schema";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleReviewFixBatchDao } from "../src/infra/database/dao/review/drizzleReviewFixBatchDao";
import { ReviewFixBatches } from "../src/application/services/review/reviewFixBatches";
import { closeTaskFixture } from "./task-api-support";
import { reviewCycleWorld, reviewInput, seedReviewTasks } from "./review-cycle-support";

afterEach(closeTaskFixture);

const REPORT_PATH = "docs/specs/issue-26/reviews/review-004.md";
const TABLE = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Corrigir API | Implementação | — |", "| 2 | refactor | low | Simplificar | Módulo | 1 |"].join("\n");

async function planWorld() {
  const world = await reviewCycleWorld();
  await seedReviewTasks(world);
  await world.service.start(reviewInput(world));
  const cycle = (await new DrizzleReviewCycleDao(world.setup.database).findOpen(world.setup.taskId))!;
  const batches = new DrizzleReviewFixBatchDao(world.setup.database);
  const reports = new DrizzleReviewCycleWorkerDao(world.setup.database);
  const entries: { event: string; fields: Record<string, unknown> }[] = [];
  const log = { info: (event: string, fields = {}) => entries.push({ event, fields }), error: () => undefined };
  return { ...world, cycle, entries, planner: new ReviewFixBatches({ reports, batches, open: { open: async () => null }, messenger: { send: async () => undefined }, log, now: () => new Date("2026-11-28T12:00:00Z") }) };
}

async function saveReport(world: Awaited<ReturnType<typeof planWorld>>, contents: string[]) {
  const [artifact] = await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH }).returning();
  const versions = [];
  for (const [index, content] of contents.entries()) {
    const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: index + 1, skill: "review", content, sha256: String(index).padEnd(64, "0"), byteSize: content.length, trigger: "stop" }).returning();
    versions.push(version!);
  }
  return versions;
}

describe("review fix batch planning", () => {
  it("V-06a falls back to the whole report and logs why the table was unreadable", async () => {
    const world = await planWorld();
    const [version] = await saveReport(world, ["Relatório sem tabela"]);
    const plan = await world.planner.plan({ cycle: world.cycle, round: 1, reportVersionId: version!.id, mode: "fail" });
    expect(plan.batches).toMatchObject([{ position: 1, number: null, label: "(padrão)", complexity: null, findings: "", state: "pending" }]);
    expect(world.entries).toEqual([{ event: "[review] batches_unreadable", fields: { cycleId: world.cycle.id, taskId: world.setup.taskId, round: 1, reason: "Tabela de lotes ausente ou inválida." } }]);
  });

  it("V-06c plans from the captured version after the report gets a newer version", async () => {
    const world = await planWorld();
    const [captured] = await saveReport(world, [TABLE, "Relatório atual sem tabela"]);
    const plan = await world.planner.plan({ cycle: world.cycle, round: 1, reportVersionId: captured!.id, mode: "fail" });
    expect(plan.batches.map(({ number, label, findings }) => [number, label, findings])).toEqual([[1, "backend", "Corrigir API"], [2, "refactor", "Simplificar"]]);
  });
});
