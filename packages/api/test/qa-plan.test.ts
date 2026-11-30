import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskReviewCycles, taskReviewRounds, taskTerminalSessions, taskPlanningDecisions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("tasks.qa plan", () => {
  it("V-09c returns latest planning documents from this cycle grouped by path", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    const session = await seedSession(world, cycle.id);
    const otherCycle = await seedCycle(world);
    const otherSession = await seedSession(world, otherCycle.id);
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1, reviewSessionId: session.id });
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: otherCycle.id, number: 1, reviewSessionId: otherSession.id });
    await seedDoc(world, session.id, "docs/qa/journeys/J-login.md", 1, "antigo");
    await seedDoc(world, session.id, "docs/qa/journeys/J-login.md", 2, "atual");
    await seedDoc(world, session.id, "docs/qa/charters/login.md", 1, "charter");
    await seedDoc(world, session.id, "docs/qa/scenarios/login.md", 1, "scenario");
    await seedDoc(world, session.id, "docs/qa/personas.md", 1, "other");
    await seedDoc(world, session.id, "docs/qa/reports/r1.md", 1, "report");
    await seedDoc(world, session.id, "docs/qa/etapa.md", 1, "stage");
    await seedDoc(world, session.id, "docs/qa/evidence/image.md", 1, "evidence");
    await seedDoc(world, otherSession.id, "docs/qa/journeys/other-cycle.md", 1, "other cycle");
    const result = await world.callerFor(world.setup.ownerId).qa.plan({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id });
    expect(result.documents).toEqual([
      { path: "docs/qa/charters/login.md", group: "charters", markdown: "charter" },
      { path: "docs/qa/journeys/J-login.md", group: "journeys", markdown: "atual" },
      { path: "docs/qa/personas.md", group: "other", markdown: "other" },
      { path: "docs/qa/scenarios/login.md", group: "scenarios", markdown: "scenario" },
    ]);
  });

  it("V-09d returns an empty plan when no planning artifact was captured and applies the read gate", async () => {
    const world = await qaCycleWorld();
    const cycle = await seedCycle(world);
    const session = await seedSession(world, cycle.id);
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1, reviewSessionId: session.id });
    await world.setup.authorize(world.setup.readerId);
    const input = { projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId: cycle.id };
    await expect(world.callerFor(world.setup.readerId).qa.plan(input)).resolves.toEqual({ documents: [] });
    await expect(world.callerFor(crypto.randomUUID()).qa.plan(input)).rejects.toMatchObject({ cause: { reason: "access_revoked" } });
  });
});

async function seedCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepRole: "qa" }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}

async function seedSession(world: Awaited<ReturnType<typeof qaCycleWorld>>, cycleId: string) {
  const [decision] = await world.setup.database.select({ id: taskPlanningDecisions.id }).from(taskPlanningDecisions);
  const [session] = await world.setup.database.insert(taskTerminalSessions).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, userId: world.setup.ownerId, planningDecisionId: decision!.id, route: "direct_execution", requestKey: crypto.randomUUID(), checkoutPath: "/checkout/removido", dirty: false, status: "ended", purpose: "qa", reviewCycleId: cycleId }).returning();
  return session!;
}

async function seedDoc(world: Awaited<ReturnType<typeof qaCycleWorld>>, sessionId: string, path: string, version: number, content: string) {
  const [existing] = await world.setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, path)).limit(1);
  const [artifact] = existing ? [existing] : await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: path, latestVersion: version }).returning();
  await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version, skill: "qa-report", sessionId, content, sha256: createHash("sha256").update(content).digest("hex"), byteSize: Buffer.byteLength(content), trigger: "stop" });
}
