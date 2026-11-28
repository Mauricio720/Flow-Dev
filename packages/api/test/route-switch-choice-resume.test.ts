import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { ROUTE_SWITCH_CONFIRMED_MESSAGE } from "../src/application/services/terminal/terminalPromptCopy";
import { DrizzleRouteSwitchDao } from "../src/infra/database/dao/terminal/drizzleRouteSwitchDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { cycle, restartedWorker, scopeOf, workerWorld } from "./session-worker-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("route switch choice on resume", () => {
  it("V-07c resumes the interrupted session with the new choice and the same conversation", async () => {
    const world = await workerWorld({ script: [{ kind: "wait_message" }, { kind: "end_turn" }] });
    const sessionId = await world.open();
    await cycle(world);
    const [session] = await world.setup.database.update(taskTerminalSessions).set({ route: "prd", model: "opus", effort: "max", status: "interrupted" }).where(eq(taskTerminalSessions.id, sessionId)).returning();
    await world.worker.registry.get(sessionId)?.abandon();
    world.worker.registry.delete(sessionId);
    const proposal = await new DrizzleRouteSwitchDao(world.setup.database).insertPending({ taskId: world.setup.taskId, planningDecisionId: session!.planningDecisionId, sessionId, fromRoute: "prd", summary: "Mudança simples.", reasons: ["Escopo definido."], proposedAt: world.clock.now() });
    await world.harness.caller.session.decideRouteSwitch({ ...scopeOf(world, sessionId), proposalId: proposal.record.id, decision: "confirm", choice: { model: "sonnet", effort: "high" }, requestKey: crypto.randomUUID() });
    const next = await restartedWorker(world);
    await next.worker.supervisor.tick();
    await Promise.all([...next.runtime.runners.values()].map((runner) => runner.settled()));
    await next.worker.idle();
    expect(next.runtime.resumes).toMatchObject([{ sessionId, claudeSessionId: session!.claudeSessionId, model: "sonnet", effort: "high", firstMessage: ROUTE_SWITCH_CONFIRMED_MESSAGE }]);
  });
});
