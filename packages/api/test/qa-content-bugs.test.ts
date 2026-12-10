import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const REPORT_PATH = "docs/qa/reports/2026-11-29-login-rodada-1.md";
const REVIEWED_AT = new Date("2026-11-30T12:00:00.000Z");
const BUG_A = "BUG-20261130-blocks-completion";
const BUG_B = "BUG-20261130-friction";

describe("tasks.qa content bug briefs", () => {
  it("V-06a returns the report summary and cited bug briefs from the round", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    const markdown = `## Resumo\nDuas falhas encontradas.\n## O que depende de você\nDecidir se aceita.\n## Bugs citados\n${BUG_A} ${BUG_B}`;
    await seedReport(world, cycle.id, markdown);
    await seedBug(world, BUG_A, "Impedir concluir", "Blocks-Completion", "open");
    await seedBug(world, BUG_B, "Atrito no formulário", "Friction", "open");
    const content = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 });
    expect(content.summary).toEqual({ overview: "Duas falhas encontradas.", operatorActions: "Decidir se aceita." });
    expect(content.bugs).toEqual([
      { id: BUG_A, title: "Impedir concluir", impact: "Blocks-Completion", status: "open", available: true },
      { id: BUG_B, title: "Atrito no formulário", impact: "Friction", status: "open", available: true },
    ]);
  });

  it("V-06b uses the latest bug version captured no later than reviewed_at", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    await seedReport(world, cycle.id, `${BUG_A}`);
    await seedBug(world, BUG_A, "Título antigo", "Friction", "open", 1, new Date("2026-11-30T10:00:00Z"));
    await seedBug(world, BUG_A, "Título posterior", "Blocks-Completion", "verified", 2, new Date("2026-11-30T13:00:00Z"));
    const content = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 });
    expect(content.bugs).toEqual([{ id: BUG_A, title: "Título antigo", impact: "Friction", status: "open", available: true }]);
  });

  it("V-06c returns no summary or bugs when the report is too large", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH, lastFailure: "Maior que 1 MB" });
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1, verdict: "rejected", reportPath: REPORT_PATH, reviewedAt: REVIEWED_AT });
    const content = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 });
    expect(content).toMatchObject({ report: { unavailable: "too_large", path: REPORT_PATH }, summary: { overview: null, operatorActions: null }, bugs: [] });
  });

  it("V-06d marks a cited bug without a captured document unavailable", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    await seedReport(world, cycle.id, BUG_A);
    const content = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 });
    expect(content.bugs).toEqual([{ id: BUG_A, title: BUG_A, impact: null, status: null, available: false }]);
  });
});

async function seedCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const created = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepRole: "qa" }).where(eq(taskReviewCycles.id, created.id));
  return created;
}

async function seedReport(world: Awaited<ReturnType<typeof qaCycleWorld>>, cycleId: string, markdown: string) {
  const [artifact] = await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "qa-execution", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop", capturedAt: REVIEWED_AT }).returning();
  await world.setup.database.insert(taskReviewRounds).values({ cycleId, number: 1, verdict: "rejected", reportPath: REPORT_PATH, reportVersionId: version!.id, reviewedAt: REVIEWED_AT });
}

async function seedBug(world: Awaited<ReturnType<typeof qaCycleWorld>>, id: string, title: string, impact: string, status: string, version = 1, capturedAt = REVIEWED_AT) {
  const path = `docs/qa/bugs/${id}.md`;
  const [existing] = await world.setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, path));
  const [artifact] = existing ? [existing] : await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: path }).returning();
  const markdown = `# ${id}: ${title}\n- **Impact (user-side):** ${impact}\n- **Status:** ${status}`;
  await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version, skill: "qa-report", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop", capturedAt });
}
