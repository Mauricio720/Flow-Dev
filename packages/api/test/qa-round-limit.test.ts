import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { seedAutomation } from "./automation-support";
import { cycle } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA round limit", () => {
  it("records a rejection at the limit without opening a correction session", async () => {
    const world = await qaCycleWorkerWorld(qaRejectedRound());
    await seedAutomation(world.setup, { stageRules: { roundLimit: 1, acceptCaveats: false }, stage: "qa" });
    await reach(world, (row) => row.state === "failed");
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const sessions = await world.setup.database.select({ purpose: taskTerminalSessions.purpose }).from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(row).toMatchObject({ state: "failed", stepRole: "execute", failureCode: "round_limit", round: 1, failure: "O QA chegou ao limite de 1 rodadas sem aprovação" });
    expect(sessions.map(({ purpose }) => purpose)).toEqual(["qa"]);
  });

  it("leaves first-round caveats for the operator at limit one", async () => {
    const world = await qaCycleWorkerWorld(qaCaveatsRound());
    await seedAutomation(world.setup, { stageRules: { roundLimit: 1, acceptCaveats: false }, stage: "qa" });
    await reach(world, (row) => row.state === "caveats");
    expect((await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id)))[0]).toMatchObject({ state: "caveats", pendingAction: null });
    expect((await world.setup.database.select({ purpose: taskTerminalSessions.purpose }).from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id))).map(({ purpose }) => purpose)).toEqual(["qa"]);
  });

  it("auto-fixes first-round caveats when the limit is three", async () => {
    const fixed = await qaCycleWorkerWorld(qaCaveatsRound());
    await seedAutomation(fixed.setup, { stageRules: { roundLimit: 3, acceptCaveats: false }, stage: "qa" });
    await reach(fixed, (row) => row.state === "executing");
    expect((await fixed.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, fixed.qaCycle.id)))[0]).toMatchObject({ state: "executing", round: 1 });
  });
});

async function reach(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, done: (row: typeof taskReviewCycles.$inferSelect) => boolean) {
  for (let tick = 0; tick < 20; tick += 1) {
    await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (row && done(row)) return row;
    world.clock.advance(1_000);
  }
  throw new Error("O QA não chegou ao estado esperado.");
}

function qaRejectedRound(): ScriptStep[] {
  return [...qaCaveatsRound().slice(0, 3), { kind: "write_file", path: "docs/qa/reports/rodada.md", content: "# Reprovado" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "relatorio: docs/qa/reports/rodada.md\netapa: execute\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
}

function qaCaveatsRound(): ScriptStep[] {
  return [{ kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: "docs/qa/reports/ressalvas.md", content: "# QA com ressalvas" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "relatorio: docs/qa/reports/ressalvas.md\netapa: ressalvas\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
}
