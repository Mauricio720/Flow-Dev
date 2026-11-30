import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskQaImages, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle } from "./session-worker-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("QA cycle handover", () => {
  it("V-05d keeps two sessions across correction and retest rounds", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa" ? qaRounds() : executeRound());
    await reach(world, (row) => row.state === "approved");
    const [cycleRow] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    const images = await world.setup.database.select().from(taskQaImages).where(eq(taskQaImages.taskId, world.setup.taskId));
    expect(cycleRow).toMatchObject({ state: "approved", round: 2, stepRole: "qa" });
    expect(rounds.map(({ number, verdict, reportPath }) => ({ number, verdict, reportPath }))).toEqual([
      { number: 1, verdict: "rejected", reportPath: REPORT_ONE },
      { number: 2, verdict: "approved", reportPath: REPORT_TWO },
    ]);
    expect(rounds.every((round) => round.reportVersionId !== null)).toBe(true);
    expect(sessions.map(({ purpose }) => purpose).sort()).toEqual(["qa", "qa_execute"]);
    expect(sessions.map(({ id }) => id)).toContain(cycleRow!.reviewSessionId);
    expect(sessions.map(({ id }) => id)).toContain(cycleRow!.executeSessionId);
    expect(sessions).toHaveLength(2);
    expect(world.runtime.starts).toHaveLength(2);
    expect(images).toMatchObject([{ failure: "not_found", content: null, roundId: rounds[0]!.id }]);
    const logs = world.log.entries.filter(({ event }) => event.startsWith("[review]"));
    expect(logs.every(({ fields }) => fields.kind === "qa" && fields.cycleId === world.qaCycle.id && fields.taskId === world.setup.taskId)).toBe(true);
    expect(logs.find(({ event }) => event === "[review] qa_images_captured")?.fields).toMatchObject({ kind: "qa", round: 1, imageCount: 1, imageFailures: 1, failureNotFound: 1 });
    expect(JSON.stringify(logs)).not.toContain("# QA: bugs abertos");
    expect(JSON.stringify(logs)).not.toContain("Execute o ciclo de QA que você acabou de planejar");
  });

  it("V-05f fixes caveats in the current round and approves the QA retest in round two", async () => {
    const world = await qaCycleWorkerWorld(({ purpose }) => purpose === "qa_execute" ? executeRound() : qaCaveatsRounds());
    await reach(world, (row) => row.state === "caveats");
    const [caveats] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    await new DrizzleReviewCycleDao(world.setup.database).requestAction({ cycleId: world.qaCycle.id, revision: caveats!.revision, action: "fix", by: world.setup.ownerId, at: world.clock.now() });
    await reach(world, (row) => row.state === "approved");
    const [finished] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.qaCycle.id));
    const sessions = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
    expect(finished).toMatchObject({ state: "approved", round: 2, stepRole: "qa" });
    expect(rounds.map(({ number, verdict }) => [number, verdict])).toEqual([[1, "caveats"], [2, "approved"]]);
    expect(sessions.map(({ purpose }) => purpose).sort()).toEqual(["qa", "qa_execute"]);
    expect(sessions).toHaveLength(2);
  });
});

async function reach(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, done: (row: typeof taskReviewCycles.$inferSelect) => boolean) {
  let lastState = "unknown";
  for (let attempt = 0; attempt < 12; attempt += 1) {
    await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    lastState = `${row?.state}/${row?.stepRole}/${row?.round}`;
    if (row && done(row)) return;
    world.clock.advance(1_000);
  }
  throw new Error(`QA não alcançou o estado esperado; último estado: ${lastState}.`);
}

const REPORT_ONE = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const REPORT_TWO = "docs/qa/reports/2026-11-23-login-rodada-2.md";

function qaRounds(): ScriptStep[] {
  return [
    { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_ONE, content: "# QA: bugs abertos\n\n![captura ausente](capturas/ausente.png)\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_ONE}\netapa: execute\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_TWO, content: "# QA: aprovado após correção\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_TWO}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" },
  ];
}

function qaCaveatsRounds(): ScriptStep[] {
  return [
    { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_ONE, content: "# QA: ressalvas\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_ONE}\netapa: ressalvas\n` }, { kind: "end_turn" }, { kind: "wait_message" },
    { kind: "write_file", path: REPORT_TWO, content: "# QA: aprovado depois do fix\n" }, { kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: `relatorio: ${REPORT_TWO}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" },
  ];
}

function executeRound(): ScriptStep[] {
  return [{ kind: "write_file", path: "docs/specs/login/qa/etapa.md", content: "etapa: qa\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
}
