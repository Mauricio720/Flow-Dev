import { eq } from "drizzle-orm";
import type { CriteriaDecision } from "../src/application/terminal/acceptanceCriteria";
import type { TerminalSessionStatus } from "../src/application/terminal/terminalSessionStatus";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { CRITERIA_V1, criteriaServiceWorld, writeCriteria } from "./criteria-support";

export type DecideWorld = Awaited<ReturnType<typeof pendingCriteriaWorld>>;
type DecideOptions = { decision?: CriteriaDecision; adjustment?: string; requestKey?: string; version?: number };

export async function pendingCriteriaWorld(sessionOverrides: Record<string, unknown> = {}) {
  const context = await criteriaServiceWorld(sessionOverrides);
  await writeCriteria(context.checkout, CRITERIA_V1);
  const proposed = await context.propose();
  if (proposed.kind !== "proposed") throw new Error("criteria proposal was not created");
  const decide = async (options: DecideOptions = {}) => {
    const record = (await context.dao.findById(proposed.criteriaId))!;
    const [session] = await context.setup.database.select({ status: taskTerminalSessions.status }).from(taskTerminalSessions).where(eq(taskTerminalSessions.id, record.sessionId));
    return context.service.decide({ record, sessionStatus: session!.status as TerminalSessionStatus, artifactVersion: options.version ?? record.artifactVersion, decision: options.decision ?? "approve", adjustment: options.adjustment, actorId: context.setup.ownerId, requestKey: options.requestKey ?? crypto.randomUUID() });
  };
  const stored = async () => (await context.dao.findById(proposed.criteriaId))!;
  const userMessages = async (sessionId = context.session.id) => (await context.messages(sessionId)).filter((row) => row.role === "user");
  return { ...context, criteriaId: proposed.criteriaId, decide, stored, userMessages };
}
