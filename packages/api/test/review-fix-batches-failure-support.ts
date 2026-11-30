import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { tickUntil } from "./review-cycle-sessions-support";
import { FOLDER } from "./plan-support";
import { reviewCycleWorkerWorld, reviewFixBatchReportScript } from "./review-cycle-world";

export const REPORT = `${FOLDER}/reviews/review-004.md`;
export const NEXT_REPORT = `${FOLDER}/reviews/review-005.md`;
export const STAGE = `${FOLDER}/reviews/etapa.md`;
export const SINGLE = ["## Prompt de correção", "", "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |", "| --- | --- | --- | --- | --- | --- |", "| 1 | backend | high | Endpoint | Serviço | — |", "| 2 | backend | medium | Cobertura | Teste | 1 |"].join("\n");
export const ONE = SINGLE.split("\n").slice(0, 5).join("\n");
export const THREE = SINGLE.replace("| 2 | backend | medium | Cobertura | Teste | 1 |", "| 2 | backend | medium | Cobertura | Teste | 1 |\n| 3 | backend | low | Resposta | API | 2 |");
export type ReviewWorld = Awaited<ReturnType<typeof reviewCycleWorkerWorld>>;

export async function failedWorld(wrongBatch: number | null) {
  const execute: import("../src/infra/terminal/scriptedSessionSteps").ScriptStep[] = [
    { kind: "write_file", path: STAGE, content: "etapa: review\nlote: 1\n" }, { kind: "end_turn" }, { kind: "wait_message" },
    ...(wrongBatch === null ? [{ kind: "end_turn" as const }, { kind: "wait_message" as const }] : [{ kind: "write_file" as const, path: STAGE, content: `etapa: review\nlote: ${wrongBatch}\n` }, { kind: "end_turn" as const }, { kind: "wait_message" as const }]),
  ];
  const world = await reviewCycleWorkerWorld([...reviewFixBatchReportScript(REPORT, wrongBatch === 3 ? THREE : SINGLE), { kind: "wait_message" }], execute);
  return { ...world, failed: await tickUntil(world, (current) => current.state === "failed") };
}

export async function requestRetry(world: ReviewWorld) {
  const [cycle] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.reviewCycle.id));
  await world.service.request({ taskId: world.setup.taskId, cycleId: cycle!.id, revision: cycle!.revision, action: "retry", by: world.setup.ownerId, at: world.worker.clock.now() });
}
