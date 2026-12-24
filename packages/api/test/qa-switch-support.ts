import { eq } from "drizzle-orm";
import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { taskReviewCycles, taskTerminalSessions } from "../src/infra/database/schema";
import { accountSetup, type AccountSetupOptions } from "./limit-accounts-support";
import { qaCycleWorkerWorld } from "./qa-cycle-support";
import { LIMIT_IN_TURN } from "./session-limit-switch-support";
import { cycle } from "./session-worker-support";

const ONE_SECOND_MS = 1_000;
const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const STAGE_PATH = "docs/specs/login/qa/etapa.md";
const QA_APPROVED: ScriptStep[] = [
  { kind: "write_file", path: STAGE_PATH, content: "etapa: plano\n" },
  { kind: "end_turn" },
  { kind: "wait_message" },
  { kind: "write_file", path: REPORT_PATH, content: "# QA aprovado\n" },
  { kind: "write_file", path: STAGE_PATH, content: `relatorio: ${REPORT_PATH}\netapa: aprovada\n` },
  { kind: "end_turn" },
  { kind: "wait_message" },
];

export async function qaCycleWithAccounts(options: AccountSetupOptions = {}) {
  const opened: string[] = [];
  const script = (context: ScriptContext) => {
    if (!opened.includes(context.sessionId)) opened.push(context.sessionId);
    return opened.indexOf(context.sessionId) === 0 ? LIMIT_IN_TURN : QA_APPROVED;
  };
  const world = await qaCycleWorkerWorld(script);
  const accounts = await accountSetup(world.setup, options);
  world.worker = world.build({ accountGate: accounts.gate });
  const row = async () => (await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id)))[0]!;
  const sessions = () => world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.reviewCycleId, world.qaCycle.id));
  const advance = async () => { world.clock.advance(ONE_SECOND_MS); await cycle(world); await cycle(world); };
  return { ...world, ...accounts, row, sessions, advance, opened };
}
