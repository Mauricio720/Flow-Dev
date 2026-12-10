import { afterEach, describe, expect, it } from "vitest";
import "./qa-bugs-permissions.test";
import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { taskArtifactVersions, taskArtifacts, taskReviewCycles, taskReviewRounds } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { DrizzleQaContentDao } from "../src/infra/database/dao/review/drizzleQaContentDao";
import { QaContentService } from "../src/application/services/review/qaContentService";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { qaCycleWorld } from "./qa-cycle-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA bugs by cycle", () => {
  it("V-07a keeps one bug with its latest cited version and first and last round", async () => {
    const { world, cycle } = await createWorld();
    await seedRound(world, cycle.id, 1, BUG_A, at(10));
    await seedRound(world, cycle.id, 2, BUG_A, at(12));
    await seedBug(world, BUG_A, "open", "Friction", 1, at(9));
    await seedBug(world, BUG_A, "verified", "Blocks-Completion", 2, at(11));
    const result = await readBugs(world, cycle.id);
    expect(result.bugs).toMatchObject([{ id: BUG_A, title: "Título verified", status: "verified", impact: "Blocks-Completion", foundInRound: 1, lastRound: 2, available: true, details: { summary: "Resumo verified." } }]);
  });

  it("V-07d ignores a round without a verdict when choosing the bug version", async () => {
    const { world, cycle } = await createWorld();
    await seedRound(world, cycle.id, 1, BUG_A, at(10));
    await seedRound(world, cycle.id, 2, BUG_A, at(12));
    await seedRound(world, cycle.id, 3, BUG_A, at(14), null);
    await seedBug(world, BUG_A, "open", "Friction", 1, at(9));
    await seedBug(world, BUG_A, "verified", "Blocks-Completion", 2, at(11));
    await seedBug(world, BUG_A, "invalid", "Cosmetic", 3, at(13));
    const result = await readBugs(world, cycle.id);
    expect(result.bugs).toMatchObject([{ id: BUG_A, status: "verified", foundInRound: 1, lastRound: 2 }]);
  });

  it("V-07e handles a cycle without citations and sorts unavailable bug documents last", async () => {
    const { world, cycle } = await createWorld();
    await seedRound(world, cycle.id, 1, "Relatório sem IDs", at(10));
    expect(await readBugs(world, cycle.id)).toEqual({ bugs: [] });
    const otherCycle = await createCycle(world);
    await seedRound(world, otherCycle.id, 1, `${BUG_A} ${BUG_B}`, at(10));
    await seedBug(world, BUG_B, "open", "Blocks-Completion", 1, at(9));
    expect((await readBugs(world, otherCycle.id)).bugs).toMatchObject([
      { id: BUG_B, available: true, status: "open", impact: "Blocks-Completion" },
      { id: BUG_A, title: BUG_A, available: false, details: null, status: null, impact: null },
    ]);
  });
});

const BUG_A = "BUG-20261209-a";
const BUG_B = "BUG-20261209-b";
const at = (hour: number) => new Date(`2026-12-09T${String(hour).padStart(2, "0")}:00:00.000Z`);

async function createWorld() {
  const world = await qaCycleWorld();
  const cycle = await createCycle(world);
  return { world, cycle };
}

async function createCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/qa", partial: false, basis: "tasks", criteriaId: null, kind: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "approved", stepRole: "qa" }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}

async function seedRound(world: Awaited<ReturnType<typeof qaCycleWorld>>, cycleId: string, number: number, markdown: string, reviewedAt: Date, verdict: "rejected" | null = "rejected") {
  const path = `docs/qa/reports/${cycleId}-round-${number}.md`;
  const [artifact] = await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: path }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "qa-execution", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop", capturedAt: reviewedAt }).returning();
  await world.setup.database.insert(taskReviewRounds).values({ cycleId, number, verdict, reportPath: path, reportVersionId: version!.id, reviewedAt });
}

async function seedBug(world: Awaited<ReturnType<typeof qaCycleWorld>>, id: string, status: string, impact: string, version: number, capturedAt: Date) {
  const path = `docs/qa/bugs/${id}.md`;
  const [existing] = await world.setup.database.select().from(taskArtifacts).where(eq(taskArtifacts.relativePath, path));
  const [artifact] = existing ? [existing] : await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: path }).returning();
  const markdown = `# ${id}: Título ${status}\n- **Status:** ${status}\n- **Impact (user-side):** ${impact}\n\n## Summary\nResumo ${status}.\n`;
  await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version, skill: "qa-report", content: markdown, sha256: createHash("sha256").update(markdown).digest("hex"), byteSize: Buffer.byteLength(markdown), trigger: "stop", capturedAt });
}

async function readBugs(world: Awaited<ReturnType<typeof qaCycleWorld>>, cycleId: string) {
  return new QaContentService(new DrizzleQaContentDao(world.setup.database)).bugs({ projectId: world.setup.project.id, taskId: world.setup.taskId, cycleId });
}
