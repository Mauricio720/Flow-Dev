import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

const REPORT_ONE = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
const REPORT_TWO = "docs/specs/login/regressao/2026-11-23-rodada-2.md";
afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("regression decisions and rounds", () => {
  it("V-06d waits for the operator after feature failures without starting an executor", async () => {
    const world = await regressionCycleWorkerWorld(roundScripts);
    await runUntil(world, "caveats");
    for (let tick = 0; tick < 3; tick += 1) await cycle(world);
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.regressionCycle.id));
    expect(sessions.map((session) => session.purpose)).toEqual(["regression"]);
    expect(sessions).toHaveLength(1);
    expect((await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]).toMatchObject({ state: "caveats", pendingAction: null, executeSessionId: null });
  });

  it("V-06e fixes only on operator request and starts a green second regression round", async () => {
    const world = await regressionCycleWorkerWorld(roundScripts);
    await runUntil(world, "caveats");
    const current = (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]!;
    const initialCodeTree = current.codeTree;
    const requested = await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: current.id, revision: current.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    expect(requested?.pendingAction).toBe("fix");
    await cycle(world);
    await cycle(world);
    const [execution] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "regression_execute"));
    expect(execution).toBeDefined();
    expect(world.runtime.starts.map((start) => start.sessionId)).toContain(execution!.id);
    const rounds = await runUntil(world, "approved");
    expect(rounds).toHaveLength(2);
    expect(rounds[1]).toMatchObject({ number: 2, verdict: "approved", reportPath: REPORT_TWO });
    expect(rounds[1]!.reviewSessionId).toBe(rounds[0]!.reviewSessionId);
    expect((await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]).toMatchObject({ state: "approved", round: 2 });
    expect((await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id)))[0]?.codeTree).not.toBe(initialCodeTree);
    const cycles = await world.setup.database.select().from(taskReviewCycles);
    expect(cycles.filter((current) => current.kind === "review" || current.kind === "qa")).toEqual([]);
  });
});

async function runUntil(world: Awaited<ReturnType<typeof regressionCycleWorkerWorld>>, state: string) {
  for (let tick = 0; tick < 12; tick += 1) {
    await cycle(world);
    const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
    if (current?.state === state) return world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.regressionCycle.id));
    world.clock.advance(1_000);
  }
  throw new Error(`Ciclo não chegou ao estado ${state}`);
}

function roundScripts(context: ScriptContext): ScriptStep[] {
  if (context.purpose === "regression_execute") return [{ kind: "write_file", path: "src/login.ts", content: "export const fixed = true;" }, { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: "etapa: regressao\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
  return [
    { kind: "write_file", path: REPORT_ONE, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | src/login.test.ts › login | feature | falha nesta branch |\n## Correções sugeridas\n### F-01\nAjustar o retorno da função." },
    { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: quebras\nrelatorio: ${REPORT_ONE}\n` },
    { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_TWO, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" },
    { kind: "write_file", path: "docs/specs/login/regressao/etapa.md", content: `etapa: aprovada\nrelatorio: ${REPORT_TWO}\n` },
    { kind: "end_turn" }, { kind: "wait_message" },
  ];
}
