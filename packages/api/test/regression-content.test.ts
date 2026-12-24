import { afterEach, describe, expect, it } from "vitest";
import { taskArtifactVersions, taskArtifacts, taskReviewRounds } from "../src/infra/database/schema";
import { RegressionContentService } from "../src/application/services/review/regressionContentService";
import { DrizzleRegressionContentDao } from "../src/infra/database/dao/review/drizzleRegressionContentDao";
import { regressionApiWorld, type RegressionApiWorld } from "./regression-api-support";
import { seedCycle } from "./qa-cycle-start-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const PATH = "docs/specs/login/regressao/2026-12-02-rodada-1.md";
const REPORT = "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | a | feature | x |\n| F-02 | b | base | x |\n| F-03 | c | base | x |\n| F-04 | d | instavel | x |\n## Correções sugeridas\n### F-01\nAjustar a soma.";

async function seedRound(world: RegressionApiWorld, cycleId: string) {
  const [artifact] = await world.setup.database.insert(taskArtifacts).values({ taskId: world.setup.taskId, projectId: world.setup.project.id, relativePath: PATH }).returning();
  const [version] = await world.setup.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, content: REPORT, skill: "spec-conformance", sha256: "x".repeat(64), byteSize: Buffer.byteLength(REPORT), trigger: "stop" } as never).returning();
  await world.setup.database.insert(taskReviewRounds).values({ cycleId, number: 1, verdict: "caveats", reportPath: PATH, reportVersionId: version!.id });
}

function contentOf(world: RegressionApiWorld, input: { cycleId: string; round: number; taskId?: string }) {
  const service = new RegressionContentService(new DrizzleRegressionContentDao(world.setup.database));
  return service.content({ projectId: world.setup.project.id, taskId: input.taskId ?? world.setup.taskId, cycleId: input.cycleId, round: input.round });
}

describe("regression round content", () => {
  it("V-05i returns the report with its counts by classification", async () => {
    const world = await regressionApiWorld();
    const cycle = await seedCycle({ world, kind: "regression", state: "caveats" });
    await seedRound(world, cycle.id);
    expect(await contentOf(world, { cycleId: cycle.id, round: 1 })).toEqual({ report: REPORT, counts: { feature: 1, base: 2, unstable: 1 } });
  });

  it("V-05i returns nulls for a round without a report", async () => {
    const world = await regressionApiWorld();
    const cycle = await seedCycle({ world, kind: "regression", state: "failed" });
    await world.setup.database.insert(taskReviewRounds).values({ cycleId: cycle.id, number: 1 });
    expect(await contentOf(world, { cycleId: cycle.id, round: 1 })).toEqual({ report: null, counts: null });
    expect(await contentOf(world, { cycleId: cycle.id, round: 2 })).toEqual({ report: null, counts: null });
  });

  it("V-05i does not find a cycle of another work or of another kind", async () => {
    const world = await regressionApiWorld();
    const review = await seedCycle({ world });
    const cycle = await seedCycle({ world, kind: "regression", state: "caveats" });
    await seedRound(world, cycle.id);
    await expect(contentOf(world, { cycleId: cycle.id, round: 1, taskId: crypto.randomUUID() })).rejects.toMatchObject({ reason: "task_unavailable" });
    await expect(contentOf(world, { cycleId: review.id, round: 1 })).rejects.toMatchObject({ reason: "task_unavailable" });
  });
});
