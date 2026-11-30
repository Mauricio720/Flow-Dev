import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle worker", () => {
  it("V-05a/b/c plans and tests in one session, records one approved round, and ignores repeated ticks", async () => {
    const world = await qaCycleWorkerWorld(() => qaSteps());
    await cycle(world);
    await cycle(world);
    const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(session).toMatchObject({ purpose: "qa", reviewCycleId: world.qaCycle.id });
    expect(world.runtime.starts).toHaveLength(1);

    for (let tick = 0; tick < 5 && world.runtime.runnerOf(session!.id).received.length < 2; tick += 1) {
      world.clock.advance(1_000);
      await cycle(world);
    }
    expect((await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id))).map(({ id }) => id)).toEqual([session!.id]);
    expect(world.runtime.runnerOf(session!.id).received).toHaveLength(2);

    for (let tick = 0; tick < 5; tick += 1) {
      world.clock.advance(1_000);
      await cycle(world);
      const [current] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
      if (current?.state === "approved") break;
    }
    const [finished] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
    expect(finished).toMatchObject({ state: "approved", stepRole: "qa", round: 1, reviewSessionId: session!.id });
    expect(rounds).toHaveLength(1);
    expect(rounds[0]).toMatchObject({ number: 1, verdict: "approved", reportPath: REPORT_PATH, reviewSessionId: session!.id });
    expect(rounds[0]!.reportVersionId).not.toBeNull();
    expect(world.runtime.starts).toHaveLength(1);
    expect(world.runtime.runnerOf(session!.id).received).toHaveLength(2);
  });
});

const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";

function qaSteps(): ScriptStep[] {
  return [
    { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" },
    { kind: "end_turn" },
    { kind: "wait_message" },
    { kind: "write_file", path: REPORT_PATH, content: "# QA aprovado\n" },
    { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_PATH}\netapa: aprovada\n` },
    { kind: "end_turn" },
    { kind: "wait_message" },
  ];
}
