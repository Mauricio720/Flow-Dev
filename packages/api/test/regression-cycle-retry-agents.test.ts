import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { regressionCycleWorkerWorld } from "./regression-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const REPORT = "docs/specs/login/regressao/2026-11-23-rodada-1.md";
const STAGE = "docs/specs/login/regressao/etapa.md";

type World = Awaited<ReturnType<typeof regressionCycleWorkerWorld>>;

describe("regression retry with another runner", () => {
  it("V-05h opens a new Regression session for the next round when the runner changed during a correction", async () => {
    const world = await regressionCycleWorkerWorld(scripts());
    const cycles = new DrizzleReviewCycleDao(world.setup.database);
    const caveats = await reach(world, "caveats");
    await cycles.requestAction({ cycleId: caveats.id, revision: caveats.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    const failed = await reach(world, "failed");
    const agents = { reviewer: { agent: "claude" as const, model: "sonnet", effort: "high" }, executor: failed.executor, clearReviewSession: true, clearExecuteSession: false };
    await cycles.requestAction({ cycleId: failed.id, revision: failed.revision, action: "retry", by: world.setup.ownerId, at: world.clock.now(), agents });
    const approved = await reach(world, "approved");
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.purpose, "regression"));
    expect(approved).toMatchObject({ round: 2 });
    expect(sessions).toHaveLength(2);
    expect(sessions.find((session) => session.id === approved.reviewSessionId)).toMatchObject({ model: "sonnet" });
    expect(approved.reviewSessionId).not.toBe(caveats.reviewSessionId);
  });
});

async function reach(world: World, state: string) {
  for (let tick = 0; tick < 14; tick += 1) {
    await cycle(world);
    const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.regressionCycle.id));
    if (current?.state === state) return (await new DrizzleReviewCycleDao(world.setup.database).findLatestByKind(world.setup.taskId, "regression"))!;
    world.clock.advance(1_000);
  }
  throw new Error(`Ciclo não chegou ao estado ${state}`);
}

function scripts() {
  let regressionSessions = 0;
  return ({ purpose }: ScriptContext): ScriptStep[] => {
    if (purpose === "regression_execute") return [{ kind: "write_file", path: STAGE, content: "etapa: inválida\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: STAGE, content: "etapa: regressao\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
    regressionSessions += 1;
    return regressionSessions === 1 ? brokenRound() : greenRound();
  };
}

function brokenRound(): ScriptStep[] {
  const content = "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|\n| F-01 | a | feature | x |\n## Correções sugeridas\n### F-01\nAjustar.";
  return [{ kind: "write_file", path: REPORT, content }, { kind: "write_file", path: STAGE, content: `etapa: quebras\nrelatorio: ${REPORT}\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}

function greenRound(): ScriptStep[] {
  const report = "docs/specs/login/regressao/2026-11-23-rodada-2.md";
  return [{ kind: "write_file", path: report, content: "## Falhas\n| ID | Teste | Classificação | Evidência |\n|---|---|---|---|" }, { kind: "write_file", path: STAGE, content: `etapa: aprovada\nrelatorio: ${report}\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}
