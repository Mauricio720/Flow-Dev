import { eq } from "drizzle-orm";
import { taskReviewCycles } from "../src/infra/database/schema";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { qaCycleWorld, qaCycleWorkerWorld } from "./qa-cycle-support";
import { cycle } from "./session-worker-support";

export const REPORT_PATH = "docs/qa/reports/2026-11-23-login-rodada-1.md";
const QA_STAGE = "docs/specs/login/qa/etapa.md";

export function blockedScript(): import("../src/infra/terminal/scriptedSessionSteps").ScriptStep[] {
  return [{ kind: "write_file", path: QA_STAGE, content: "etapa: plano\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: QA_STAGE, content: "etapa: bloqueada\nmotivo: app indisponível\n" }, { kind: "end_turn" }, { kind: "wait_message" }, { kind: "write_file", path: REPORT_PATH, content: "# Aprovado\n" }, { kind: "write_file", path: QA_STAGE, content: `relatorio: ${REPORT_PATH}\netapa: aprovada\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
}

export async function reach(world: Awaited<ReturnType<typeof qaCycleWorkerWorld>>, state: string) {
  for (let tick = 0; tick < 12; tick += 1) {
    world.clock.advance(1_000); await cycle(world);
    const [row] = await world.setup.database.select().from(taskReviewCycles).where(eq(taskReviewCycles.id, world.qaCycle.id));
    if (row?.state === state) return row;
  }
  throw new Error(`O ciclo não alcançou ${state}.`);
}

export async function seedCaveatsCycle(world: Awaited<ReturnType<typeof qaCycleWorld>>) {
  const cycle = await new DrizzleReviewCycleDao(world.setup.database).create({ taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: world.hostId, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), reviewer: { agent: "claude", model: "opus", effort: "max" }, executor: { agent: "claude", model: "sonnet", effort: "high" }, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, kind: "qa", stepRole: "qa" });
  await world.setup.database.update(taskReviewCycles).set({ state: "caveats" }).where(eq(taskReviewCycles.id, cycle.id));
  return cycle;
}
