import { asc, eq } from "drizzle-orm";
import { expect } from "vitest";
import { DrizzleNotificationRelevanceDao } from "../src/infra/database/dao/notifications/drizzleNotificationRelevanceDao";
import { taskReviewCycles } from "../src/infra/database/schema";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import { automationRow, engineAutomation, pauseNotices } from "./automation-engine-support";
import { controllers } from "./automation-world-support";
import { FOLDER } from "./plan-support";
import { cycleAtCurrentTime } from "./review-cycle-sessions-support";
import { reviewCycleWorkerWorld } from "./review-cycle-world";

const STAGE_PATH = `${FOLDER}/reviews/etapa.md`;
const MAX_TICKS = 30;
const report = (number: string): ScriptStep[] => [{ kind: "write_file", path: `${FOLDER}/reviews/review-${number}.md`, content: `Relatório ${number}` }, { kind: "write_file", path: STAGE_PATH, content: `etapa: execute\nrelatorio: ${FOLDER}/reviews/review-${number}.md\n` }, { kind: "end_turn" }, { kind: "wait_message" }];
export const REJECTED_TWICE: ScriptStep[] = [...report("004"), ...report("005")];
export const CORRECTED: ScriptStep[] = [{ kind: "write_file", path: STAGE_PATH, content: "etapa: review\n" }, { kind: "end_turn" }, { kind: "wait_message" }];

export async function automatedReviewWorld(reviewScript: ScriptStep[], executeScript: ScriptStep[], roundLimit: number) {
  const world = await reviewCycleWorkerWorld(reviewScript, executeScript);
  await engineAutomation(world, { stage: "review", stageRules: { roundLimit, acceptCaveats: false } });
  const shared = controllers(world);
  const resume = async () => shared.controller.resume(shared.actor, { ...shared.scope, revision: (await automationRow(world)).revision });
  const cycles = () => world.setup.database.select().from(taskReviewCycles).orderBy(asc(taskReviewCycles.startedAt));
  const tickUntil = async (reached: () => Promise<boolean>) => {
    for (let tick = 0; tick < MAX_TICKS; tick += 1) {
      if (await reached()) return;
      await cycleAtCurrentTime(world.worker);
    }
    expect({ automation: await automationRow(world), cycles: await cycles() }).toBe("estado esperado");
  };
  const pausedWith = (pauseCode: string) => tickUntil(async () => (await automationRow(world)).pauseCode === pauseCode);
  return { ...world, resume, cycles, tickUntil, pausedWith };
}

export async function expectNotices(world: Parameters<typeof pauseNotices>[0], relevant: boolean[]) {
  const relevance = new DrizzleNotificationRelevanceDao(world.setup.database);
  const notices = await pauseNotices(world);
  const current = await Promise.all(notices.map((notice) => relevance.isStillRelevant(notice as never)));
  expect(current).toEqual(relevant);
  return notices;
}
