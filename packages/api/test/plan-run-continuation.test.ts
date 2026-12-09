import { afterEach, describe, expect, it, vi } from "vitest";
import { asc, eq } from "drizzle-orm";
import { taskTerminalMessages } from "../src/infra/database/schema";
import { finishAfterContinuation, ignoreContinuations, planRunWorkerWorld, planSessions, runRow, tickUntil } from "./plan-run-step-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  vi.restoreAllMocks();
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

const TWO_SESSIONS = [{ taskIds: ["task_01"] }, { taskIds: ["task_02"] }];
const AUTOMATIC_PREFIX = "Mensagem automática do Flow Dev";

async function userMessages(world: Awaited<ReturnType<typeof planRunWorkerWorld>>, sessionId: string) {
  const rows = await world.setup.database.select().from(taskTerminalMessages).where(eq(taskTerminalMessages.sessionId, sessionId)).orderBy(asc(taskTerminalMessages.occurredAt));
  return rows.filter((row) => row.role === "user").map((row) => row.content);
}

describe("PlanRunStep continuation", () => {
  it("asks a session that stopped with open tasks to continue, and goes on once it finishes them", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld((_context, index) => finishAfterContinuation(index === 0 ? "01" : "02"), TWO_SESSIONS);
    await world.start();
    expect(await tickUntil(world, async () => (await planSessions(world)).length === 2)).toBe(true);
    const [first] = await planSessions(world);
    const messages = await userMessages(world, first!.id);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toContain(`${AUTOMATIC_PREFIX}: sua resposta terminou com tarefas não concluídas (01).`);
    expect((await runRow(world)).state).toBe("running");
  });

  it("pauses after two automatic requests when the session keeps stopping", async () => {
    vi.spyOn(console, "info").mockImplementation(() => undefined);
    const world = await planRunWorkerWorld(() => ignoreContinuations("01"), TWO_SESSIONS);
    await world.start();
    expect(await tickUntil(world, async () => (await runRow(world)).state === "paused")).toBe(true);
    const [session] = await planSessions(world);
    expect((await userMessages(world, session!.id)).filter((content) => content.startsWith(AUTOMATIC_PREFIX))).toHaveLength(2);
    expect((await runRow(world)).pauseReason).toContain("depois dos pedidos automáticos para continuar");
    expect(await planSessions(world)).toHaveLength(1);
  });
});
