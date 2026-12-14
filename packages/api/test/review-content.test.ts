import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { EXECUTOR, REVIEWER, reviewCycleWorld } from "./review-cycle-support";
import { directReviewWorld } from "./review-direct-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

type World = Awaited<ReturnType<typeof reviewCycleWorld>>;
type CycleKind = "review" | "qa";

const REPORT_PATH = "docs/specs/login/reviews/review-001.md";
const REPORT = "# Revisão 001\n\n## Veredito: REPROVADO\n\nFalta o login.\n\n| Bloqueante | Importante | Menor |\n|---|---|---|\n| 1 | 0 | 0 |\n\n## Achados\n\n### B-1 (Bloqueante) — Login ausente\n- **Onde:** `login.ts:1`\n- **Problema:** não entra.\n- **Correção esperada:** entra.\n\n## O que depende de você\nNada.\n";
const SUMMARY = { reason: "Falta o login.", findings: [{ id: "B-1", severity: "blocking", title: "Login ausente", where: "`login.ts:1`", problem: "não entra.", fix: "entra." }], pending: { kind: "operator", markdown: "Nada." } };
const EMPTY_SUMMARY = { reason: null, findings: [], pending: null };

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.review content", () => {
  it("CA-02 CA-03 CA-04 returns the captured report version of the round with its summary", async () => {
    const world = await reviewCycleWorld();
    const cycle = await seedCycle(world);
    await seedReport(world, cycle.id, 1, "# versão antiga");
    await seedReport(world, cycle.id, 2, REPORT);
    const caller = world.reviewCallerFor(world.setup.ownerId).review;
    await expect(caller.content(scope(world, cycle.id, 2))).resolves.toEqual({ report: { markdown: REPORT }, summary: SUMMARY });
    await expect(caller.content(scope(world, cycle.id, 1))).resolves.toEqual({ report: { markdown: "# versão antiga" }, summary: EMPTY_SUMMARY });
  });

  it("CA-08 reports a missing or oversized report without a summary", async () => {
    const world = await reviewCycleWorld();
    const cycle = await seedCycle(world);
    await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH, lastFailure: "Maior que 1 MB" });
    const missingPath = "docs/specs/login/reviews/review-002.md";
    await world.setup.database.insert(taskReviewRounds).values([{ cycleId: cycle.id, number: 1, verdict: "rejected", reportPath: REPORT_PATH }, { cycleId: cycle.id, number: 2, verdict: "rejected", reportPath: missingPath }]);
    const caller = world.reviewCallerFor(world.setup.ownerId).review;
    await expect(caller.content(scope(world, cycle.id, 1))).resolves.toEqual({ report: { unavailable: "too_large", path: REPORT_PATH }, summary: EMPTY_SUMMARY });
    await expect(caller.content(scope(world, cycle.id, 2))).resolves.toEqual({ report: { unavailable: "missing", path: missingPath }, summary: EMPTY_SUMMARY });
  });

  it("CA-09 lets a reader fetch the round and refuses other people, other rounds and QA cycles", async () => {
    const world = await reviewCycleWorld();
    const cycle = await seedCycle(world);
    const qaCycle = await seedCycle(world, "qa");
    await seedReport(world, cycle.id, 1, REPORT);
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: qaCycle.id, number: 1, verdict: "rejected", reportPath: REPORT_PATH });
    await world.setup.authorize(world.setup.readerId);
    await expect(world.reviewCallerFor(world.setup.readerId).review.content(scope(world, cycle.id, 1))).resolves.toMatchObject({ summary: SUMMARY });
    await expect(world.reviewCallerFor("30000000-0000-4000-8000-000000000099").review.content(scope(world, cycle.id, 1))).rejects.toMatchObject({ code: "FORBIDDEN" });
    const owner = world.reviewCallerFor(world.setup.ownerId).review;
    await expect(owner.content(scope(world, cycle.id, 7))).rejects.toMatchObject({ cause: { reason: "task_unavailable" } });
    await expect(owner.content(scope(world, qaCycle.id, 1))).rejects.toMatchObject({ cause: { reason: "task_unavailable" } });
    await expect(owner.content(scope(world, crypto.randomUUID(), 1))).rejects.toMatchObject({ cause: { reason: "task_unavailable" } });
  });

  it("CA-10 returns the round of a direct-route review the same way", async () => {
    const world = await directReviewWorld();
    const { criteriaId } = await world.approveCriteria();
    const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ ...cycleInput(world), basis: "criteria", criteriaId, tasksFolder: "docs/specs/login-sem-senha" });
    await seedReport(world, cycle.id, 1, REPORT);
    await expect(world.reviewCallerFor(world.setup.ownerId).review.content(scope(world, cycle.id, 1))).resolves.toEqual({ report: { markdown: REPORT }, summary: SUMMARY });
  });
});

function scope(world: World, cycleId: string, round: number) {
  return { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId, round };
}

function cycleInput(world: World) {
  return { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: "host-review-content", startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: REVIEWER, executor: EXECUTOR, tasksFolder: "docs/specs/login", partial: false, basis: "tasks" as const, criteriaId: null };
}

async function seedCycle(world: World, kind: CycleKind = "review") {
  const created = await new DrizzleReviewCycleDao(world.setup.database).create({ ...cycleInput(world), kind });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved" }).where(eq(taskReviewCycles.id, created.id));
  return created;
}

async function seedReport(world: World, cycleId: string, round: number, markdown: string) {
  const [existing] = await world.setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, REPORT_PATH)).limit(1);
  const [artifact] = existing ? [existing] : await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH, latestVersion: round }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: round, skill: "spec-conformance", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop" }).returning();
  await world.setup.database.insert(taskReviewRounds).values({ cycleId, number: round, verdict: "rejected", reportPath: REPORT_PATH, reportVersionId: version!.id });
}
