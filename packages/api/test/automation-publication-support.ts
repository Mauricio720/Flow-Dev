import { eq } from "drizzle-orm";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { taskAutomations, taskTerminalSessions } from "../src/infra/database/schema";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { automationRow, engineAutomation } from "./automation-engine-support";
import { realPublicationFixture } from "./publication-support";
import { seedTaskSet } from "./plan-support";
import { RecordingLog } from "./session-worker-support";
import { git, githubOf } from "./worktree-support";

export async function publishingAutomationWorld() {
  const { work, harness, hostId } = await realPublicationFixture();
  const { setup, worktree } = work;
  const { database } = setup;
  git(work.clone, ["push", "-q", githubOf(work.clone), "HEAD:refs/heads/main"]);
  await seedTaskSet({ setup, clone: work.clone } as never, { ids: ["task_01"], statuses: { task_01: "completed" } });
  await engineAutomation({ setup }, { stage: "publication" });
  await new DrizzleSessionHostDao(database).beat({ hostId, workerId: "worker-1", heartbeatAt: new Date() });
  const step = buildAutomationStep(buildWorkerParts(database, { env: harness.env, hostId, tools: { has: async () => true }, log: new RecordingLog() }));
  const latest = async () => (await new DrizzlePublicationDao(database).latestForTask(setup.taskId))!;
  const automation = () => automationRow({ setup });
  const forgetPublicationId = () => database.update(taskAutomations).set({ publicationId: null }).where(eq(taskAutomations.taskId, setup.taskId));
  const endSessions = () => database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.taskId, setup.taskId));
  return { setup, worktree, step, latest, automation, forgetPublicationId, endSessions };
}
