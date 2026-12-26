import { eq } from "drizzle-orm";
import { expect } from "vitest";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { taskAutomations, taskReviewCycles } from "../src/infra/database/schema";
import { automationRows, automationWorld, HOME_MACHINE, seedCycle, TASK_IDS } from "./automation-world-support";
import { RecordingLog } from "./session-worker-support";
import { HARNESS_NOW } from "./terminal-harness";

const DONE = Object.fromEntries(TASK_IDS.map((id) => [id, "completed"]));
export const CLAIM_REASON = "A operadora do trabalho mudou.";

export async function stepWorld(options: Parameters<typeof automationWorld>[0] = { statuses: DONE, items: null }) {
  const world = await automationWorld(options);
  await world.start();
  const { database } = world.setup;
  const step = buildAutomationStep(buildWorkerParts(database, { env: world.harness.env, now: () => HARNESS_NOW, hostId: HOME_MACHINE, tools: { has: async () => true }, log: new RecordingLog() }));
  const row = async () => (await automationRows(world))[0]!;
  const change = (values: Record<string, unknown>) => database.update(taskAutomations).set(values).where(eq(taskAutomations.taskId, world.setup.taskId));
  const resume = async (userId = world.setup.ownerId) => world.controller.resume({ userId, sessionId: world.setup.sessionId }, { ...world.scope, revision: (await row()).revision });
  return { ...world, step, row, change, resume, cycles: () => database.select().from(taskReviewCycles) };
}

export async function expectHeld(world: Awaited<ReturnType<typeof stepWorld>>, pauseReason: string) {
  await world.step.run();
  const paused = await world.row();
  expect(paused).toMatchObject({ state: "paused", pauseCode: "work_changed", pauseReason });
  await world.step.run();
  expect((await world.row()).revision).toBe(paused.revision);
  expect(await world.cycles()).toEqual([]);
}

export async function expectMovesAfterResume(world: Awaited<ReturnType<typeof stepWorld>>) {
  await world.step.run();
  expect((await world.row()).state).toBe("paused");
  await world.resume();
  await seedCycle(world, "reviewing");
  await world.step.run();
  expect(await world.row()).toMatchObject({ state: "running", stage: "review", pauseCode: null });
}
