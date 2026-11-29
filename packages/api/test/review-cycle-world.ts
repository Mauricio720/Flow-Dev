import type { ScriptContext, ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import type { WorkerOverrides } from "../src/infra/sessionWorkerComposition";
import { reviewCycleContext, reviewInput, seedReviewTasks } from "./review-cycle-support";
import { workerWorld } from "./session-worker-support";
import { FOLDER } from "./plan-support";
import type { ReviewStartInput } from "../src/application/services/review/reviewCycleService";
import { taskReviewFixLabels } from "../src/infra/database/schema";
import { and, eq } from "drizzle-orm";

const REVIEW_SCRIPT: ScriptStep[] = [{ kind: "wait_message" }];
const TEST_TOOLS = { has: async () => true };
const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
type ReviewScript = ScriptStep[] | ((context: ScriptContext) => ScriptStep[]);

export function reviewFixBatchReportScript(reportPath: string, content: string): ScriptStep[] {
  return [{ kind: "write_file", path: reportPath, content }, { kind: "write_file", path: STAGE_PATH, content: `etapa: execute\nrelatorio: ${reportPath}\n` }, { kind: "end_turn" }];
}

export async function reviewCycleWorkerWorld(reviewScript: ReviewScript = REVIEW_SCRIPT, executeScript: ReviewScript = REVIEW_SCRIPT, overrides: Partial<WorkerOverrides> = {}, fixes?: ReviewStartInput["fixes"]) {
  const script = (input: ScriptContext) => resolveScript(input.purpose === "review" ? reviewScript : executeScript, input);
  const worker = await workerWorld({ script }, { tools: TEST_TOOLS, ...overrides });
  const world = await reviewCycleContext(worker);
  await seedReviewTasks(world);
  const reviewCycle = await world.service.start(reviewInput(world, fixes ? { fixes } : {}));
  if (!supportsFixBatches(reviewScript)) await world.setup.database.delete(taskReviewFixLabels).where(and(eq(taskReviewFixLabels.cycleId, reviewCycle.id), eq(taskReviewFixLabels.label, "(padrão)")));
  return { ...world, worker, reviewCycle };
}

function resolveScript(script: ReviewScript, context: ScriptContext) {
  return typeof script === "function" ? script(context) : script;
}

function supportsFixBatches(script: ReviewScript) {
  if (typeof script === "function") return true;
  return script.some((step) => step.kind === "write_file" && (step.content.includes("| Lote | Tipo |") || step.content.includes("Nenhuma correção.")));
}
