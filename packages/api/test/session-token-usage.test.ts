import { afterEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import type { SessionTokenDao } from "../src/application/database/dao/sessionTokenDao";
import { SessionHandlerFactory } from "../src/application/services/terminal/sessionHandlers";
import type { SessionLogFields } from "../src/application/services/terminal/sessionLog";
import { SessionTokenUsage } from "../src/application/services/terminal/sessionTokenUsage";
import { DrizzleSessionTokenDao } from "../src/infra/database/dao/terminal/drizzleSessionTokenDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { executionWorld, seedSession } from "./terminal-execution-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const NOW = new Date("2026-12-16T17:00:00.000Z");
const ZERO = { input: 0, cacheRead: 0, cacheWrite: 0, output: 0 };
const BIG_NUMBER = 3_000_000_000;

async function tokenWorld(dao?: (real: SessionTokenDao) => SessionTokenDao) {
  const world = await executionWorld();
  const session = await seedSession(world, { status: "running", runtime: "flow_dev" });
  const logs: Array<{ event: string; fields: SessionLogFields | undefined }> = [];
  const log = { info: () => undefined, error: (event: string, fields?: SessionLogFields) => { logs.push({ event, fields }); } };
  const real = new DrizzleSessionTokenDao(world.setup.database);
  const tokens = new SessionTokenUsage({ tokens: dao ? dao(real) : real, now: () => NOW, log });
  const onExit = vi.fn(async () => undefined);
  const factory = new SessionHandlerFactory({ recorder: {} as never, permissions: {} as never, onExit, tokens, log });
  const resumeHandlers = () => factory.handlersFor(session as never);
  const row = async () => (await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, session.id)))[0]!;
  return { world, session, factory, handlers: resumeHandlers(), resumeHandlers, row, logs, onExit };
}

describe("session token usage in the worker", () => {
  it("V-08a replaces the stored totals with each larger total of the same execution", async () => {
    const { handlers, factory, row } = await tokenWorld();
    handlers.onTokenUsage!({ ...ZERO, output: 100 });
    handlers.onTokenUsage!({ ...ZERO, output: 250 });
    await factory.flush();
    expect(await row()).toMatchObject({ tokensOutput: 250, tokensInput: 0, tokensBase: null, tokensAt: NOW });
  });

  it("V-08b applies the stored total as a base once when the first total of a resumed run is smaller", async () => {
    const { world, session, resumeHandlers, factory, row } = await tokenWorld();
    await world.setup.database.update(taskTerminalSessions).set({ tokensInput: 0, tokensCacheRead: 0, tokensCacheWrite: 0, tokensOutput: 1000 }).where(eq(taskTerminalSessions.id, session.id));
    const resumed = resumeHandlers();
    resumed.onTokenUsage!({ ...ZERO, output: 200 });
    await factory.flush();
    expect(await row()).toMatchObject({ tokensOutput: 1200, tokensBase: { ...ZERO, output: 1000 } });
    resumed.onTokenUsage!({ ...ZERO, output: 300 });
    await factory.flush();
    expect(await row()).toMatchObject({ tokensOutput: 1300, tokensBase: { ...ZERO, output: 1000 } });
  });

  it("V-08c replaces the stored total, with no base, when the first total of a resumed run is larger", async () => {
    const { world, session, resumeHandlers, factory, row } = await tokenWorld();
    await world.setup.database.update(taskTerminalSessions).set({ tokensInput: 0, tokensCacheRead: 0, tokensCacheWrite: 0, tokensOutput: 1000 }).where(eq(taskTerminalSessions.id, session.id));
    resumeHandlers().onTokenUsage!({ ...ZERO, output: 1500 });
    await factory.flush();
    expect(await row()).toMatchObject({ tokensOutput: 1500, tokensBase: null });
  });

  it("stores totals above 2^31 without overflow", async () => {
    const { handlers, factory, row } = await tokenWorld();
    handlers.onTokenUsage!({ input: BIG_NUMBER, cacheRead: BIG_NUMBER, cacheWrite: 1, output: BIG_NUMBER });
    await factory.flush();
    expect(await row()).toMatchObject({ tokensInput: BIG_NUMBER, tokensCacheRead: BIG_NUMBER, tokensCacheWrite: 1, tokensOutput: BIG_NUMBER });
  });
});

describe("token usage failures and exits", () => {
  it("V-08d only logs when saving fails, and the session keeps its normal exit", async () => {
    const failing = (real: SessionTokenDao): SessionTokenDao => ({ read: (sessionId) => real.read(sessionId), save: async () => { throw new Error("banco indisponível"); } });
    const { session, handlers, factory, logs, onExit } = await tokenWorld(failing);
    handlers.onTokenUsage!({ ...ZERO, output: 10 });
    handlers.onExit({ kind: "ended" });
    await factory.flush();
    expect(logs).toEqual([{ event: "token-usage-save-failed", fields: { sessionId: session.id, error: "banco indisponível" } }]);
    expect(onExit).toHaveBeenCalledWith(session, { kind: "ended" });
  });

  it("V-08e keeps the totals and passes the usage-limit exit through unchanged", async () => {
    const { session, handlers, factory, row, onExit } = await tokenWorld();
    const limit = { kind: "failed" as const, detail: "Limite de uso atingido", limit: true as const };
    handlers.onTokenUsage!({ ...ZERO, output: 400 });
    handlers.onExit(limit);
    await factory.flush();
    expect(await row()).toMatchObject({ tokensOutput: 400 });
    expect(onExit).toHaveBeenCalledWith(session, limit);
  });
});
