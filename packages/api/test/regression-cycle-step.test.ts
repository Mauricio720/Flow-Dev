import { afterEach, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression cycle worker", () => {
  it("V-06c runs one full regression round and approves a green suite", async () => {
    const world = await regressionCycleWorkerWorld(regressionSteps());
    await cycle(world);
    await cycle(world);
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.regressionCycle.id));
    expect(session).toMatchObject({ purpose: "regression", reviewCycleId: world.regressionCycle.id });
    expect(world.runtime.starts).toHaveLength(1);
    expect(world.runtime.starts[0]!.prompt).toContain("uma vez a suíte completa de testes unitários e de integração");
    expect(session!.reviewCycleId).toBe(world.regressionCycle.id);
    const treeAtStart = (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]?.codeTree;
    expect(treeAtStart).not.toBeNull();
    for (let tick = 0; tick < 8; tick += 1) {
      world.clock.advance(1_000);
      await cycle(world);
      const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
      if (current?.state === "approved") break;
    }
    const [finished] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.regressionCycle.id));
    expect(finished).toMatchObject({ kind: "regression", state: "approved", stepRole: "regression", round: 1, reviewSessionId: session!.id });
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ number: 1, verdict: "approved", reportPath: REPORT_PATH, reviewSessionId: session!.id });
    expect(rounds[0]!.reportVersionId).not.toBeNull();
    await cycle(world);
    expect(world.runtime.starts).toHaveLength(1);
  });
  it("reopens a missing regression execute session with the correction prompt", async () => {
    const world = await regressionCycleWorkerWorld(incompleteFix);
    await untilCaveats(world);
    await interruptFixBeforeSession(world);
    expect(await fixSessions(world)).toHaveLength(0);
    const startsBefore = world.runtime.starts.length;
    await cycle(world);
    await cycle(world);
    expect(await fixSessions(world)).toHaveLength(1);
    expect(world.runtime.starts).toHaveLength(startsBefore + 1);
    const prompt = world.runtime.starts.at(-1)?.prompt ?? "";
    expect(prompt).toContain(REPORT_PATH);
    expect(prompt).toContain("etapa: regressao");
    expect(prompt).not.toContain("reviews/etapa.md");
    world.clock.advance(1_000);
    await cycle(world);
    expect(world.log.entries).toContainEqual(expect.objectContaining({ event: "[review] stage_read", fields: expect.objectContaining({ role: "execute", stage: "regressao" }) }));
  });
});

type World = Awaited<ReturnType<typeof regressionCycleWorkerWorld>>;
const REPORT_PATH = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
function regressionSteps() {
  return [
    { kind: "write_file", path: REPORT_PATH, content: "## Resumo\n## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" },
    { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: aprovada\nrelatorio: ${REPORT_PATH}\n` },
    { kind: "end_turn" },
    { kind: "wait_message" },
  ] satisfies ScriptStep[];
}

async function untilCaveats(world: World) {
  for (let tick = 0; tick < 8; tick += 1) {
    await cycle(world);
    const current = (await new DrizzleReviewCycleDao(world.setup.database).findOpen(world.setup.taskId));
    if (current?.state === "caveats") return;
    world.clock.advance(1_000);
  }
  throw new Error("A Regressão não chegou à correção.");
}

async function interruptFixBeforeSession(world: World) {
  const [interrupted] = await world.setup.database.update(taskReviewCycles).set({ state: "executing", stepRole: "execute", stepStartedAt: world.clock.now() }).where(eq(taskReviewCycles.id, world.regressionCycle.id)).returning();
  expect(interrupted).toMatchObject({ executeSessionId: null, pendingAction: null });
}

function fixSessions(world: World) {
  return world.setup.database.select().from(taskTerminalSessions).where(and(eq(taskTerminalSessions.reviewCycleId, world.regressionCycle.id), eq(taskTerminalSessions.purpose, "regression_execute")));
}

function incompleteFix(context: import("../src/infra/terminal/scriptedSessionSteps").ScriptContext) {
  if (context.purpose === "regression_execute") return [{ kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: "etapa: regressao\n" }, { kind: "end_turn" }, { kind: "wait_message" }] as const;
  return [
    { kind: "write_file", path: REPORT_PATH, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | login | feature | falha |\n## Correções sugeridas\n### F-01\nAjustar o login." },
    { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: quebras\nrelatorio: ${REPORT_PATH}\n` },
    { kind: "end_turn" },
    { kind: "wait_message" },
  ] as const;
}
