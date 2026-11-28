import { afterEach, describe, expect, it } from "vitest";
import { asc, eq } from "drizzle-orm";
import { taskIssueClaims, taskReviewCycles, taskReviewRounds, taskTerminalSessions } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { cycle, workerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { reviewCycleContext, reviewInput } from "./review-cycle-support";
import { tickUntil } from "./review-cycle-sessions-support";
import { APPROVED_CONTENT, DIRECT_CRITERIA_PATH, enableDirectRoute } from "./review-direct-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const FOLDER = "docs/specs/login-sem-senha";
const STAGE = `${FOLDER}/reviews/etapa.md`;
const REPORT_1 = `${FOLDER}/reviews/review-001.md`;
const REPORT_2 = `${FOLDER}/reviews/review-002.md`;
const REVIEW_TWICE: ScriptStep[] = [
  { kind: "write_file", path: REPORT_1, content: "Reprovado" }, { kind: "write_file", path: STAGE, content: `etapa: execute\nrelatorio: ${REPORT_1}\n` }, { kind: "end_turn" }, { kind: "wait_message" },
  { kind: "write_file", path: REPORT_2, content: "Aprovado" }, { kind: "write_file", path: STAGE, content: `etapa: aprovada\nrelatorio: ${REPORT_2}\n` }, { kind: "end_turn" }, { kind: "wait_message" },
];
const EXECUTION: ScriptStep[] = [{ kind: "write_file", path: STAGE, content: "etapa: review\n" }, { kind: "end_turn" }, { kind: "wait_message" }];

async function directCycleWorld(reviewScript: ScriptStep[], executeScript: ScriptStep[] = EXECUTION) {
  const script = (input: { purpose: string }) => input.purpose === "review" ? reviewScript : executeScript;
  const worker = await workerWorld({ script }, { tools: { has: async () => true } });
  const world = await enableDirectRoute(await reviewCycleContext(worker));
  await world.approveCriteria();
  const reviewCycle = await world.service.start(reviewInput(world));
  return { ...world, worker, reviewCycle };
}

const sessionsOf = (world: Awaited<ReturnType<typeof directCycleWorld>>) => world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.reviewCycle.id)).orderBy(asc(taskTerminalSessions.openedAt));

describe("review rounds on the direct route", () => {
  it("V-09e drives rejected, execution and approved rounds without a task set, as in the #9 cycle", async () => {
    const world = await directCycleWorld(REVIEW_TWICE);
    expect(world.reviewCycle).toMatchObject({ basis: "criteria", criteriaPath: DIRECT_CRITERIA_PATH });
    await tickUntil(world, (current) => current.state === "executing");
    const [review, execution] = await sessionsOf(world);
    expect(await world.harness.context.readPrompt(review!.id)).toContain(APPROVED_CONTENT);
    expect(await world.harness.context.readPrompt(execution!.id)).toContain("Não altere os critérios.");
    const approved = await tickUntil(world, (current) => current.state === "approved");
    expect(approved).toMatchObject({ round: 2, basis: "criteria" });
    const rounds = await world.setup.database.select().from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, world.reviewCycle.id)).orderBy(asc(taskReviewRounds.number));
    expect(rounds.map((round) => [round.number, round.verdict, round.reportPath])).toEqual([[1, "rejected", REPORT_1], [2, "approved", REPORT_2]]);
  });

  it("V-09f still stops when the operator loses the claim and fails when the stage document is not updated", async () => {
    const stalled = await directCycleWorld([{ kind: "end_turn" }, { kind: "wait_message" }]);
    const failed = await tickUntil(stalled, (current) => current.state === "failed");
    expect(failed.failure).toBe(`A sessão de revisão terminou sem atualizar ${STAGE}.`);
    const lost = await directCycleWorld([{ kind: "wait_message" }]);
    await cycle(lost.worker);
    await lost.setup.database.delete(taskIssueClaims).where(eq(taskIssueClaims.taskId, lost.setup.taskId));
    await cycle(lost.worker);
    const [stopped] = await lost.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, lost.reviewCycle.id));
    expect(stopped).toMatchObject({ state: "stopped", stopReason: "Você não opera mais este trabalho." });
  });
});
