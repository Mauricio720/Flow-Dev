import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { criteriaApprovedMessage } from "../src/application/services/terminal/criteriaPromptCopy";
import { taskAcceptanceCriteria, taskTerminalSessions } from "../src/infra/database/schema";
import { brokerWorld, cycle, messagesOf, restartedWorker, scopeOf, workerWorld } from "./session-worker-support";
import { CRITERIA_PATH, CRITERIA_V1, writeCriteria } from "./criteria-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => {
  await closeTaskFixture();
  await cleanupTerminalFolders();
});

describe("session message delivery", () => {
  it("V-24j hands the queued messages to the runtime in order, exactly as typed, and marks both in the same tick", async () => {
    const world = await brokerWorld([]);
    const id = await world.open({ prompt: "primeiro prompt" });
    await cycle(world);
    const send = (content: string) => world.harness.caller.session.send({ ...scopeOf(world, id), content, requestKey: crypto.randomUUID() });
    await send("/flow-dev:spec-to-tasks  A");
    await send("B");
    await cycle(world);
    expect(world.runtime.runnerOf(id).received).toEqual(["primeiro prompt", "/flow-dev:spec-to-tasks  A", "B"]);
    const users = (await messagesOf(world, id)).filter((message) => message.role === "user");
    expect(users.map((message) => [message.content, message.deliveredAt])).toEqual([["/flow-dev:spec-to-tasks  A", world.clock.now()], ["B", world.clock.now()]]);
  });

  it("does not deliver a message again on the next tick, and leaves a queued message of a session that is not running alone", async () => {
    const world = await brokerWorld([]);
    const id = await world.open();
    await cycle(world);
    await world.harness.caller.session.send({ ...scopeOf(world, id), content: "uma vez", requestKey: crypto.randomUUID() });
    await cycle(world);
    await cycle(world);
    expect(world.runtime.runnerOf(id).received.filter((text) => text === "uma vez")).toHaveLength(1);
  });

  it("V-04e delivers a criteria decision of an interrupted session through the existing resume, without a new session", async () => {
    const world = await workerWorld({ script: [{ kind: "text", text: `Critérios gravados.\n\n\`\`\`flow-dev-criterios\narquivo: ${CRITERIA_PATH}\n\`\`\`` }, { kind: "wait_message" }, { kind: "end_turn" }] });
    await writeCriteria(world.clone, CRITERIA_V1);
    const sessionId = await world.open();
    await world.setup.database.update(taskTerminalSessions).set({ route: "direct_execution" }).where(eq(taskTerminalSessions.id, sessionId));
    await cycle(world);
    const [criteria] = await world.setup.database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.sessionId, sessionId));
    await world.setup.database.update(taskTerminalSessions).set({ status: "interrupted" }).where(eq(taskTerminalSessions.id, sessionId));
    await world.worker.registry.get(sessionId)?.abandon();
    world.worker.registry.delete(sessionId);
    const decided = await world.harness.caller.session.decideCriteria({ ...scopeOf(world, sessionId), criteriaId: criteria!.id, artifactVersion: criteria!.artifactVersion, decision: "approve", requestKey: crypto.randomUUID() });
    expect(decided.criteria).toMatchObject({ state: "approved", markdown: CRITERIA_V1, path: CRITERIA_PATH });
    const next = await restartedWorker(world);
    await next.worker.supervisor.tick();
    await Promise.all([...next.runtime.runners.values()].map((runner) => runner.settled()));
    await next.worker.idle();
    expect(next.runtime.resumes).toMatchObject([{ sessionId, firstMessage: criteriaApprovedMessage(CRITERIA_PATH) }]);
    expect(await world.setup.database.select({ id: taskTerminalSessions.id }).from(taskTerminalSessions).where(eq(taskTerminalSessions.taskId, world.setup.taskId))).toEqual([{ id: sessionId }]);
  });

});
