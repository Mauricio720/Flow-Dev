import { eq } from "drizzle-orm";
import type { CodexStatus } from "../src/application/terminal/codexCatalog";
import { DrizzleRouteSwitchDao } from "../src/infra/database/dao/terminal/drizzleRouteSwitchDao";
import { taskRouteSwitches, taskTerminalMessages, taskTerminalSessions } from "../src/infra/database/schema";
import { createSessionControllers } from "../src/infra/sessionInteractionComposition";
import { createSessionRouter } from "../src/routers/session";
import { sessionValues, world } from "./terminal-tracking-support";

export const CODEX_STATUS: CodexStatus = { available: true, reason: null, version: "0.9", refreshedAt: "2026-11-27T10:00:00Z", models: [{ id: "gpt-5-codex", label: "GPT-5 Codex", isDefault: true, efforts: ["low", "high"], defaultEffort: "high" }] };

export async function switchWorld(session: Record<string, unknown> = { agent: "claude", model: "opus", effort: "max" }) {
  const { setup, decisionId } = await world();
  const [row] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { runtime: "flow_dev", route: "prd", status: "waiting", ...session })).returning();
  const dao = new DrizzleRouteSwitchDao(setup.database);
  const proposal = (await dao.insertPending({ taskId: setup.taskId, planningDecisionId: decisionId, sessionId: row!.id, fromRoute: "prd", summary: "Mudança simples.", reasons: ["Escopo definido."], proposedAt: new Date("2026-11-27T10:00:00Z") })).record;
  const choices = { agents: new Set(["claude", "codex"] as const), catalog: { codexStatus: async () => CODEX_STATUS } };
  const controllers = createSessionControllers(setup.database, { workAuthorization: { requireOperate: async ({ projectId, taskId, actorId }) => ({ projectId, taskId, actorId, sourceSnapshotId: "snapshot", claimRevision: 1 }) }, now: () => new Date("2026-11-27T10:06:00Z"), choices });
  const caller = createSessionRouter(() => controllers).createCaller({ principal: { userId: setup.ownerId }, requestId: "route-switch-choice" });
  const input = { projectId: setup.project.id, taskId: setup.taskId, sessionId: row!.id, proposalId: proposal.id, decision: "confirm" as const, requestKey: crypto.randomUUID() };
  const decide = (overrides: Record<string, unknown> = {}) => caller.decideRouteSwitch({ ...input, ...overrides });
  const attempt = (overrides: Record<string, unknown> = {}) => decide(overrides).then(() => null, (caught: { code: string; message: string; cause?: { reason: string } }) => caught);
  const sessionRow = async () => (await setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, row!.id)))[0]!;
  const switchRow = async () => (await setup.database.select().from(taskRouteSwitches).where(eq(taskRouteSwitches.id, proposal.id)))[0]!;
  const messages = () => setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, row!.id));
  return { setup, session: row!, input, decide, attempt, sessionRow, switchRow, messages };
}
