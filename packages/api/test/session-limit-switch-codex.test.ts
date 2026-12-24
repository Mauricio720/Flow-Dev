import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createWorkAccountService } from "../src/infra/agentAccountComposition";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { FAILOVER_NOW } from "./work-account-failover-support";
import { CODEX_MODEL, codexSwitchWorld } from "./session-limit-switch-codex-support";

afterEach(closeTaskFixture);

describe("account switch for Codex sessions", () => {
  it("V-07b (Codex) skips the account whose catalog lacks the session model and opens the successor in the next one with headroom", async () => {
    const world = await codexSwitchWorld();
    const old = await world.session({ agent: "codex", model: CODEX_MODEL, agentAccountId: world.codexPessoal.id });
    const outcome = await world.onLimit(old.id);
    expect(outcome).toMatchObject({ switched: true, fromLabel: "Pessoal", toLabel: "Extra" });
    const successorId = (outcome as { successorId: string }).successorId;
    const [successor] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, successorId));
    expect(successor).toMatchObject({ agent: "codex", model: CODEX_MODEL, agentAccountId: world.codexExtra.id, continuesSessionId: old.id });
  });

  it("V-07b (Codex) stops with no candidate when no other account offers the session model", async () => {
    const world = await codexSwitchWorld();
    const old = await world.session({ agent: "codex", model: "gpt-9", agentAccountId: world.codexPessoal.id });
    expect(await world.onLimit(old.id)).toEqual({ switched: false, reason: "no_candidate" });
  });

  it("V-07a (Codex) opens a Codex session in the account that offers the model when the chosen one is exhausted", async () => {
    const world = await codexSwitchWorld();
    const authorization = { requireOperate: async () => undefined } as never;
    const service = createWorkAccountService(world.setup.database, authorization, { hostId: machineIdentity(), now: () => FAILOVER_NOW });
    const resolved = await service.resolve({ taskId: world.setup.taskId, agent: "codex", actorId: world.setup.ownerId, model: CODEX_MODEL });
    expect(resolved).toBe(world.codexExtra.id);
  });
});
