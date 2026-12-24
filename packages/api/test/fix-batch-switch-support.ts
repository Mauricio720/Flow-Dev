import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { FOLDER } from "./plan-support";
import { accountSetup, type AccountSetupOptions } from "./limit-accounts-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";
import { LIMIT_IN_TURN } from "./session-limit-switch-support";

export const BATCH_REPORT = `${FOLDER}/reviews/review-004.md`;
const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
const SINGLE_BATCH_TABLE = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Endpoint | Serviço | — |"].join("\n");
const BATCH_DONE: ScriptStep[] = [{ kind: "write_file", path: STAGE_PATH, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" }, { kind: "wait_message" }];
const REVIEW_HOLD: ScriptStep[] = [...reviewFixBatchReportScript(BATCH_REPORT, SINGLE_BATCH_TABLE), { kind: "wait_message" }];

export async function fixBatchWithAccounts(options: AccountSetupOptions = {}) {
  const executions: string[] = [];
  const execute = (context: ScriptContext) => {
    if (!executions.includes(context.sessionId)) executions.push(context.sessionId);
    return executions.indexOf(context.sessionId) === 0 ? LIMIT_IN_TURN : BATCH_DONE;
  };
  const world = await reviewCycleWorkerWorld(REVIEW_HOLD, execute);
  const accounts = await accountSetup(world.setup, options);
  world.worker.worker = world.worker.build({ accountGate: accounts.gate });
  return { ...world, ...accounts, executions };
}
