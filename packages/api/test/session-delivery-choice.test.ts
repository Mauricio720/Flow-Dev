import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { MessageDeliveryStep } from "../src/application/services/terminal/messageDelivery";
import { PendingRequestRegistry } from "../src/application/services/terminal/pendingRequestRegistry";
import { RequestCancellation } from "../src/application/services/terminal/requestCancellation";
import { SessionHandleRegistry } from "../src/application/services/terminal/sessionHandleRegistry";
import { SessionRequestGate } from "../src/application/services/terminal/sessionRequestGate";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { DrizzleSessionStatusDao } from "../src/infra/database/dao/terminal/drizzleSessionStatusDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { PERMISSION_PAYLOAD } from "./session-interaction-support";
import { RecordingLog, cycle, messagesOf, workerWorld } from "./session-worker-support";

afterEach(async () => closeTaskFixture());

async function rejectChoice(closeRuntime: () => Promise<void>) {
  const world = await workerWorld({ script: [{ kind: "wait_message" }] });
  const sessionId = await world.open();
  await cycle(world);
  await world.worker.registry.get(sessionId)?.abandon();
  world.worker.registry.delete(sessionId);
  await world.setup.database.update(taskTerminalSessions).set({ model: "sonnet", effort: "high" }).where(eq(taskTerminalSessions.id, sessionId));
  const requests = new DrizzleSessionRequestDao(world.setup.database);
  const pending = await requests.insertRequest({ sessionId, kind: "permission", toolUseId: "pending-permission", payload: PERMISSION_PAYLOAD });
  const cancellation = new RequestCancellation({ requests, registry: new PendingRequestRegistry(), gate: new SessionRequestGate(), now: world.clock.now });
  const calls = { close: 0 };
  const pushed: string[] = [];
  const handle = { push: (text: string) => pushed.push(text), applyChoice: async () => { throw new Error("modelo recusado"); }, interrupt: async () => undefined, close: async () => { calls.close += 1; await closeRuntime(); }, abandon: async () => undefined };
  const registry = new SessionHandleRegistry();
  registry.set(sessionId, handle);
  const messages = new DrizzleSessionMessageDao(world.setup.database);
  await messages.insertUserMessage({ sessionId, content: "Confirmada", requestKey: crypto.randomUUID() });
  const log = new RecordingLog();
  await new MessageDeliveryStep({ registry, messages, sessions: new DrizzleTerminalSessionDao(world.setup.database), status: new DrizzleSessionStatusDao(world.setup.database), cancellation, flush: () => world.worker.flush(), now: world.clock.now, log }).run();
  const [session] = await world.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId));
  return { world, sessionId, session, request: await requests.findById(pending.id), messages: await messagesOf(world, sessionId), calls, pushed, registry, log };
}

describe("session choice delivery", () => {
  it("V-08d closes the runtime, cancels requests, ends the session and leaves the confirmation undelivered", async () => {
    const result = await rejectChoice(async () => undefined);
    expect(result.calls.close).toBe(1);
    expect(result.pushed).toEqual([]);
    expect(result.request).toMatchObject({ status: "cancelled" });
    expect(result.session).toMatchObject({ status: "ended", endReason: "route_switch_choice_rejected" });
    expect(result.messages.find((message) => message.content === "Confirmada")).toMatchObject({ deliveredAt: null, undelivered: true });
    expect(result.messages.find((message) => message.role === "system")?.content).toBe("A troca de modelo foi recusada pelo runtime: modelo recusado. A sessão foi encerrada.");
    expect(result.registry.get(result.sessionId)).toBeUndefined();
  });

  it("finishes session cleanup when closing the runtime throws", async () => {
    const result = await rejectChoice(async () => { throw new Error("close falhou"); });
    expect(result.calls.close).toBe(1);
    expect(result.request).toMatchObject({ status: "cancelled" });
    expect(result.session).toMatchObject({ status: "ended", endReason: "route_switch_choice_rejected" });
    expect(result.log.entries).toContainEqual({ level: "error", event: "delivery_close_failed", fields: { sessionId: result.sessionId, error: "close falhou" } });
  });
});

describe("applying a stored choice", () => {
  it("applies the choice before pushing and logs route_switch.choice_applied", async () => {
    const world = await workerWorld({ script: [{ kind: "wait_message" }] });
    const sessionId = await world.open();
    await cycle(world);
    await world.setup.database.update(taskTerminalSessions).set({ model: "sonnet", effort: "high" }).where(eq(taskTerminalSessions.id, sessionId));
    const calls: string[] = [];
    const handle = { push: (text: string) => { calls.push(`push:${text}`); }, applyChoice: async (choice: { model: string; effort: string }) => { calls.push(`choice:${choice.model}/${choice.effort}`); return true; }, interrupt: async () => undefined, close: async () => undefined, abandon: async () => undefined };
    const registry = new SessionHandleRegistry();
    registry.set(sessionId, handle);
    const messages = new DrizzleSessionMessageDao(world.setup.database);
    await messages.insertUserMessage({ sessionId, content: "Confirmada", requestKey: crypto.randomUUID() });
    const log = new RecordingLog();
    const cancellation = new RequestCancellation({ requests: new DrizzleSessionRequestDao(world.setup.database), registry: new PendingRequestRegistry(), gate: new SessionRequestGate(), now: world.clock.now });
    await new MessageDeliveryStep({ registry, messages, sessions: new DrizzleTerminalSessionDao(world.setup.database), status: new DrizzleSessionStatusDao(world.setup.database), cancellation, flush: () => world.worker.flush(), now: world.clock.now, log }).run();
    expect(calls).toEqual(["choice:sonnet/high", "push:Confirmada"]);
    expect(log.entries).toContainEqual({ level: "info", event: "route_switch.choice_applied", fields: { sessionId, model: "sonnet", effort: "high" } });
  });
});
