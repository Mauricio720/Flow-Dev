import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { notificationDeliveries, notificationInbox, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle, workerWorld } from "./session-worker-support";
import { recordedDeliveries } from "./support/notificationPoints";
import { sessionNotificationBroker } from "./support/sessionNotificationBroker";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("session opening notification", () => {
  it("V-06g records EV-13 when a work session fails to open", async () => {
    const context = await workerWorld({ script: [{ kind: "fail", detail: "O agente não abriu." }] });
    const sessionId = await context.open();
    await cycle(context);
    const [row] = await context.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId));
    expect(row!.status).toBe("launch_failed");
    expect((await recordedDeliveries(context.setup.database)).map((delivery) => [delivery.kind, delivery.occurrenceKey, delivery.refs])).toEqual([["EV-13", `EV-13:${context.setup.taskId}:${sessionId}`, { sessionId }]]);
    expect((await recordedDeliveries(context.setup.database))[0]!.content.detail).toEqual({ kind: "text", text: "O agente não abriu." });
  });
  it("does not notify an opening request when the session is already ended", async () => {
    const context = await workerWorld({ script: [] }, { permissions: undefined });
    const sessionId = await context.open();
    await cycle(context);
    const { broker, session, tracker, registry } = await sessionNotificationBroker(context, sessionId);
    await context.setup.database.update(taskTerminalSessions).set({ status: "ended" }).where(eq(taskTerminalSessions.id, sessionId));
    const pending = broker.handle(session, { toolName: "AskUserQuestion", toolUseId: "ended-request", input: { questions: [] }, suggestions: [] });
    await tracker.idle();
    expect(await context.setup.database.select().from(notificationDeliveries)).toEqual([]);
    expect(await context.setup.database.select().from(notificationInbox)).toEqual([]);
    for (const id of registry.ids()) registry.take(id)!.resolve({ behavior: "allow" });
    await pending;
  });
});
