import { eq } from "drizzle-orm";
import { DrizzleSessionSuccessionDao } from "../src/infra/database/dao/terminal/drizzleSessionSuccessionDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { seedLoggedInAccount } from "./work-account-failover-support";
import { executionWorld, seedSession } from "./terminal-execution-support";

export const SUCCESSION_AT = new Date("2026-12-17T12:00:00.000Z");

export async function successionWorld() {
  const world = await executionWorld();
  const dao = new DrizzleSessionSuccessionDao(world.setup.database);
  const account = await seedLoggedInAccount(world.setup, "Trabalho");
  const successor = () => ({ id: crypto.randomUUID(), requestKey: crypto.randomUUID(), agentAccountId: account.id });
  const runningSession = (overrides: Record<string, unknown> = {}) => seedSession(world, { status: "running", runtime: "flow_dev", hostId: "host-h", workerId: "worker-1", ...overrides });
  const sessionById = async (id: string) => (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, id)))[0]!;
  const succeed = (oldSessionId: string, oldStatus: "ended" | "launch_failed" = "ended") => dao.succeed({ oldSessionId, oldStatus, reason: "limite", at: SUCCESSION_AT, successor: successor() });
  return { world, setup: world.setup, dao, account, successor, runningSession, sessionById, succeed };
}
