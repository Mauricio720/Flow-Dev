import { and, eq } from "drizzle-orm";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { taskReviewCycles, taskReviewFixLabels, taskTerminalSessions } from "../src/infra/database/schema";
import { FOLDER } from "./plan-support";
import { accountSetup, type AccountSetupOptions } from "./limit-accounts-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";
import { LIMIT_IN_TURN } from "./session-limit-switch-support";
import { cycle } from "./session-worker-support";

const ONE_SECOND_MS = 1_000;
const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
export const REPORT_PATH = `${FOLDER}/reviews/review-004.md`;
const REVIEW_DONE: ScriptStep[] = [{ kind: "write_file", path: REPORT_PATH, content: "Relatório do ciclo" }, { kind: "write_file", path: STAGE_PATH, content: `etapa: execute\nrelatorio: ${REPORT_PATH}\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
const EXECUTION_HOLD: ScriptStep[] = [{ kind: "wait_message" }];

export async function reviewCycleWithAccounts(options: AccountSetupOptions = {}) {
  const reviewSessions: string[] = [];
  const review = (context: ScriptContext) => {
    if (!reviewSessions.includes(context.sessionId)) reviewSessions.push(context.sessionId);
    return reviewSessions.indexOf(context.sessionId) === 0 ? LIMIT_IN_TURN : REVIEW_DONE;
  };
  const world = await reviewCycleWorkerWorld(review, EXECUTION_HOLD);
  const { setup, reviewCycle } = world;
  await setup.database.delete(taskReviewFixLabels).where(and(eq(taskReviewFixLabels.cycleId, reviewCycle.id), eq(taskReviewFixLabels.label, "(padrão)")));
  const accounts = await accountSetup(setup, options);
  world.worker.worker = world.worker.build({ accountGate: accounts.gate });
  const row = async () => (await setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, reviewCycle.id)))[0]!;
  const sessions = () => setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, reviewCycle.id));
  const advance = async () => { world.worker.clock.advance(ONE_SECOND_MS); await cycle(world.worker); await cycle(world.worker); };
  return { ...world, ...accounts, row, sessions, advance, reviewSessions };
}
