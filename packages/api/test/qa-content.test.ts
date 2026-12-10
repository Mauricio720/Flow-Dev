import { createHash } from "node:crypto";
import { access, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import "./qa-content-bugs.test";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskPlanningDecisions, taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa content", () => {
  it("V-09a returns the report version and image map belonging to the requested QA round", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedQaCycle(world);
    const first = await seedReport(world, cycle.id, 1, "# rodada antiga");
    const second = await seedReport(world, cycle.id, 2, "# rodada atual");
    const result = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 });
    expect(result).toEqual({ report: { markdown: "# rodada antiga" }, images: [{ sourcePath: "docs/qa/evidence/r1.png", imageId: first.imageId, failure: null }], summary: { overview: null, operatorActions: null }, bugs: [] });
    const latest = await world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 2 });
    expect(latest).toEqual({ report: { markdown: "# rodada atual" }, images: [{ sourcePath: "docs/qa/evidence/r2.png", imageId: second.imageId, failure: null }], summary: { overview: null, operatorActions: null }, bugs: [] });
    await expect(world.callerFor(world.setup.ownerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: crypto.randomUUID(), round: 1 })).rejects.toMatchObject({ cause: { reason: "task_unavailable" } });
  });

  it("V-09b reports oversized and absent stored versions without reading a checkout", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedQaCycle(world);
    await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH, lastFailure: "Maior que 1 MB" });
    const missingPath = "docs/qa/reports/missing.md";
    await world.setup.database.insert(taskReviewRounds).values([{ cycleId: cycle.id, number: 1, verdict: "rejected", reportPath: REPORT_PATH }, { cycleId: cycle.id, number: 2, verdict: "rejected", reportPath: missingPath }]);
    const caller = world.callerFor(world.setup.ownerId).qa;
    await expect(caller.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 })).resolves.toEqual({ report: { unavailable: "too_large", path: REPORT_PATH }, images: [], summary: { overview: null, operatorActions: null }, bugs: [] });
    await expect(caller.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 2 })).resolves.toEqual({ report: { unavailable: "missing", path: missingPath }, images: [], summary: { overview: null, operatorActions: null }, bugs: [] });
  });

  it("V-09d allows project readers to fetch content through the same read gate", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedQaCycle(world);
    await seedReport(world, cycle.id, 1, "# membro leitor");
    await world.setup.authorize(world.setup.readerId);
    await expect(world.callerFor(world.setup.readerId).qa.content({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id, round: 1 })).resolves.toMatchObject({ report: { markdown: "# membro leitor" } });
  });

  it("V-08d and V-10a read persisted content after checkout removal while get stays metadata-only", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedQaCycle(world);
    const checkout = await mkdtemp(join(tmpdir(), "qa-checkout-"));
    const markdown = "QA_PRIVATE_REPORT ".repeat(50_000);
    const { imageId } = await seedReport(world, cycle.id, 1, markdown);
    const [decision] = await world.setup.database.select({ id: taskPlanningDecisions.id }).from(taskPlanningDecisions).where(eq(taskPlanningDecisions.taskId, world.setup.taskId));
    const [session] = await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "direct_execution", requestKey: crypto.randomUUID(), checkoutPath: checkout, dirty: false, status: "ended", purpose: "qa", reviewCycleId: cycle.id }).returning();
    const [round] = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, cycle.id));
    await world.setup.database.update(taskReviewCycles).set({ reviewSessionId: session!.id }).where(eq(taskReviewCycles.id, cycle.id));
    await world.setup.database.update(taskReviewRounds).set({ reviewSessionId: session!.id }).where(eq(taskReviewRounds.id, round!.id));
    await world.setup.database.update(taskArtifactVersions).set({ sessionId: session!.id }).where(eq(taskArtifactVersions.id, round!.reportVersionId!));
    const imageBytes = new Uint8Array(5_242_880).fill(0x5a);
    await world.setup.database.update(taskQaImages).set({ content: imageBytes, byteSize: imageBytes.byteLength }).where(eq(taskQaImages.id, imageId!));
    await rm(checkout, { recursive: true, force: true });
    await expect(access(checkout)).rejects.toMatchObject({ code: "ENOENT" });
    const scope = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id };
    const view = await world.callerFor(world.setup.ownerId).qa.get({ projectId: scope.projectId, taskId: scope.taskId });
    expect(view.cycle?.rounds[0]).toMatchObject({ number: 1, reportPath: REPORT_PATH, reportVersionId: expect.any(String) });
    expect(JSON.stringify(view)).not.toContain("QA_PRIVATE_REPORT");
    const content = await world.callerFor(world.setup.ownerId).qa.content({ ...scope, round: 1 });
    expect(content).toEqual({ report: { markdown }, images: [{ sourcePath: "docs/qa/evidence/r1.png", imageId, failure: null }], summary: { overview: null, operatorActions: null }, bugs: [] });
    await expect(world.callerFor(world.setup.ownerId).qa.plan(scope)).resolves.toEqual({ documents: [] });
  });
});

const REPORT_PATH = "docs/qa/reports/2026-11-29-login-rodada-1.md";

async function seedQaCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const created = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepRole: "qa" }).where(eq(taskReviewCycles.id, created.id));
  return created;
}

async function seedReport(world: Awaited<ReturnType<typeof qaCycleWorld>>, cycleId: string, round: number, markdown: string, withImage = true) {
  const [existing] = await world.setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, REPORT_PATH)).limit(1);
  const [artifact] = existing ? [existing] : await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: REPORT_PATH, latestVersion: round }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: round, skill: "qa-execution", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop" }).returning();
  const [reviewRound] = await world.setup.database.insert(taskReviewRounds).values({ cycleId, number: round, verdict: "rejected", reportPath: REPORT_PATH, reportVersionId: version!.id }).returning();
  if (!withImage) return { imageId: null };
  const sourcePath = `docs/qa/evidence/r${round}.png`;
  const [image] = await world.setup.database.insert(taskQaImages).values({ roundId: reviewRound!.id, taskId: world.setup.taskId, projectId: world.setup.project.id, sourcePath, failure: null, contentType: "image/png", byteSize: 3, sha256: "abc", content: new Uint8Array([1, 2, 3]) }).returning();
  return { imageId: image!.id };
}
