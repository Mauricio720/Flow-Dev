import { eq } from "drizzle-orm";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { automationRow, engineAutomation } from "./automation-engine-support";
import { directAutomationWorld, directConfig } from "./automation-direct-world-support";
import { HOME_MACHINE } from "./automation-world-support";
import { RecordingLog } from "./session-worker-support";

export async function directStepWorld(session: Record<string, unknown> = {}) {
  const world = await directAutomationWorld({ criteria: false, session: { claudeSessionId: "claude-direct", ...session } });
  await engineAutomation(world, { stage: "execution", config: directConfig });
  const { database } = world.setup;
  const step = buildAutomationStep(buildWorkerParts(database, { env: world.harness.env, hostId: HOME_MACHINE, tools: { has: async () => true }, log: new RecordingLog() }));
  const sessionChange = (values: Record<string, unknown>) => database.update(taskTerminalSessions).set(values).where(eq(taskTerminalSessions.id, world.session.id));
  const note = (content: string) => database.insert(taskTerminalMessages).values({ sessionId: world.session.id, role: "system", content, occurredAt: new Date() });
  const deliver = () => database.update(taskTerminalMessages).set({ deliveredAt: new Date() }).where(eq(taskTerminalMessages.sessionId, world.session.id));
  const resume = async () => world.controller.resume(world.actor, { ...world.scope, revision: (await automationRow(world)).revision });
  return { ...world, step, sessionChange, note, deliver, resume };
}
