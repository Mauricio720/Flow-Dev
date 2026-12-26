import { eq } from "drizzle-orm";
import { taskAutomationEvents, taskAutomations, notificationInbox, taskTerminalMessages } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { seedAutomation } from "./automation-support";
import { worldConfig } from "./automation-world-support";
import { leaveOpen, planRunWorkerWorld, planSessions } from "./plan-run-step-support";
import type { ScriptStep } from "../src/infra/terminal/scriptedSessionSteps";
import type { WorkerWorld } from "./session-worker-support";

export async function engineAutomation(world: Pick<WorkerWorld, "setup">, values: Parameters<typeof seedAutomation>[1] = {}) {
  return seedAutomation(world.setup, { hostId: machineIdentity(), config: worldConfig, ...values });
}

export async function automationRow(world: Pick<WorkerWorld, "setup">) {
  const [row] = await world.setup.database.select().from(taskAutomations).where(eq(taskAutomations.taskId, world.setup.taskId));
  return row!;
}

export async function historyOf(world: Pick<WorkerWorld, "setup">) {
  const rows = await world.setup.database.select().from(taskAutomationEvents).orderBy(taskAutomationEvents.createdAt);
  return rows.map(({ kind, stage, round }) => ({ kind, stage, round }));
}

export async function userMessagesOf(world: Pick<WorkerWorld, "setup">, sessionId: string) {
  const rows = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId)).orderBy(taskTerminalMessages.occurredAt);
  return rows.filter((row) => row.role === "user").map((row) => row.content);
}

export function pauseNotices(world: Pick<WorkerWorld, "setup">) {
  return world.setup.database.select().from(notificationInbox).where(eq(notificationInbox.kind, "EV-29")).orderBy(notificationInbox.createdAt);
}

export async function planAutomationWorld(first: ScriptStep[], resumeScript: ScriptStep[] = leaveOpen("01")) {
  let script = first;
  const world = await planRunWorkerWorld(() => script, [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }, { taskIds: ["task_03"] }], { resumeScript });
  const started = await world.start();
  const automation = await engineAutomation(world, { stage: "execution" });
  const sessions = () => planSessions(world);
  return { ...world, started, automation, sessions, rescript: (next: ScriptStep[]) => { script = next; } };
}
