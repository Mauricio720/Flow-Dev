import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { CriteriaService } from "../src/application/services/terminal/criteriaService";
import { RouteSwitchService } from "../src/application/services/terminal/routeSwitchService";
import { DrizzleRouteSwitchDao } from "../src/infra/database/dao/terminal/drizzleRouteSwitchDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { notificationDeliveries, notificationInbox, taskAcceptanceCriteria, taskRouteSwitches, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle, workerWorld, type WorkerWorld } from "./session-worker-support";
import { requestsOf } from "./session-interaction-support";
import { criteriaServiceWorld, CRITERIA_PATH, CRITERIA_V1, writeCriteria } from "./criteria-support";
import { sessionValues, world } from "./terminal-tracking-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";
import { blockSettledTransition, sessionNotificationBroker } from "./support/sessionNotificationBroker";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const QUESTION = [{ question: "Quem pode ver?", header: "Visibilidade", multiSelect: false, options: [{ label: "Só membros", description: "d1" }, { label: "Todos", description: "d2" }] }];
const answer = (context: WorkerWorld, requestId: string) => new DrizzleSessionRequestDao(context.setup.database).answerIfPending({ requestId, answer: { answers: { [QUESTION[0]!.question]: "Todos" } }, answeredBy: context.setup.ownerId, at: context.clock.now() });

describe("session and card notification points", () => {
  it("V-06a records EV-02 for each question the agent asks, one per request", async () => {
    const context = await workerWorld({ script: [{ kind: "ask", questions: QUESTION }, { kind: "ask", questions: QUESTION }] }, { permissions: undefined });
    const sessionId = await context.open();
    await cycle(context);
    const [first] = await requestsOf(context.setup, sessionId);
    expect((await recordedDeliveries(context.setup.database)).map((row) => [row.kind, row.occurrenceKey, row.refs])).toEqual([["EV-02", `EV-02:${context.setup.taskId}:${sessionId}:${first!.id}`, { sessionId, requestId: first!.id }]]);
    expect((await recordedDeliveries(context.setup.database))[0]!.content.detail).toEqual({ kind: "question", requestId: first!.id, questions: QUESTION });
    const barrier = blockSettledTransition();
    try {
      await answer(context, first!.id);
      const running = cycle(context);
      await barrier.entered;
      await barrier.inserted;
      await context.worker.idle();
      const [session] = await context.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId));
      const requests = await requestsOf(context.setup, sessionId);
      expect(session!.status).toBe("asking");
      expect((await recordedDeliveries(context.setup.database)).map((row) => row.occurrenceKey).sort()).toEqual(requests.map((request) => `EV-02:${context.setup.taskId}:${sessionId}:${request.id}`).sort());
      barrier.release();
      await running;
    } finally { barrier.release(); barrier.restore(); }
  });
  it("records each request opened while the session stays asking for all channels", async () => {
    const context = await workerWorld({ script: [] }, { permissions: undefined });
    const sessionId = await context.open();
    await cycle(context);
    const { broker, session, tracker, registry } = await sessionNotificationBroker(context, sessionId);
    const first = broker.handle(session, { toolName: "AskUserQuestion", toolUseId: "first", input: { questions: QUESTION }, suggestions: [] });
    await tracker.idle();
    const second = broker.handle(session, { toolName: "AskUserQuestion", toolUseId: "second", input: { questions: QUESTION }, suggestions: [] });
    await tracker.idle();
    const requests = await requestsOf(context.setup, sessionId);
    const keys = requests.map((request) => `EV-02:${context.setup.taskId}:${sessionId}:${request.id}`).sort();
    const deliveries = await context.setup.database.select().from(notificationDeliveries);
    const inbox = await context.setup.database.select().from(notificationInbox);
    expect(requests).toHaveLength(2);
    expect((await context.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId)))[0]!.status).toBe("asking");
    expect(inbox.map((row) => row.occurrenceKey).sort()).toEqual(keys);
    expect(deliveries.filter((row) => row.channel === "telegram").map((row) => row.occurrenceKey).sort()).toEqual(keys);
    expect(deliveries.filter((row) => row.channel === "email").map((row) => row.occurrenceKey).sort()).toEqual(keys);
    for (const id of registry.ids()) registry.take(id)!.resolve({ behavior: "allow" });
    await Promise.all([first, second]);
  });
  it("V-01h records permission titles without attaching details to completion events", async () => {
    const context = await workerWorld({ script: [{ kind: "permission", toolName: "Bash", input: { command: "pnpm test" } }] }, { permissions: undefined });
    const sessionId = await context.open({ permissionMode: "ask_all" });
    await cycle(context);
    const [request] = await requestsOf(context.setup, sessionId);
    const [delivery] = await recordedDeliveries(context.setup.database);
    expect(delivery!.content.detail).toEqual({ kind: "permission", requestId: request!.id, title: "Rodar comando:" });
  });

  it("V-06b records EV-03 when the acceptance criteria card is created on the direct route", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    const service = new CriteriaService({ criteria: context.dao, messages: new DrizzleSessionMessageDao(context.setup.database), capture: context.capture, log: { info: () => {}, error: () => {} }, now: () => new Date(), notifications: realRecorder(context.setup.database) });
    const result = await service.propose({ sessionId: context.session.id, assistantMessageId: crypto.randomUUID(), block: { valid: true, path: CRITERIA_PATH } });
    const [card] = await context.setup.database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.sessionId, context.session.id));
    expect(result).toEqual({ kind: "proposed", criteriaId: card!.id });
    expect(await recordedDeliveries(context.setup.database)).toMatchObject([{ kind: "EV-03", occurrenceKey: `EV-03:${context.setup.taskId}:${card!.id}`, refs: { criteriaId: card!.id }, content: { projectName: context.setup.project.name, issueNumber: 41, issueTitle: "Título", detail: { kind: "text", text: expect.stringContaining("CA-01 Login por link.") } }, userId: context.setup.ownerId, taskId: context.setup.taskId }]);
  });

  it("V-06c records EV-04 when a route switch card is created", async () => {
    const { setup, decisionId } = await world();
    await setup.database.update(tasks).set({ planningDecisionId: decisionId }).where(eq(tasks.id, setup.taskId));
    const [session] = await setup.database.insert(taskTerminalSessions).values(sessionValues(setup, decisionId, { route: "prd", status: "waiting" })).returning();
    const service = new RouteSwitchService({ routeSwitches: new DrizzleRouteSwitchDao(setup.database), messages: new DrizzleSessionMessageDao(setup.database), log: { info: () => {}, error: () => {} }, now: () => new Date(), notifications: realRecorder(setup.database) });
    await service.propose({ sessionId: session!.id, assistantMessageId: crypto.randomUUID(), block: { valid: true, summary: "Mudança pequena.", reasons: ["Escopo definido."] } });
    const [proposal] = await setup.database.select().from(taskRouteSwitches).where(eq(taskRouteSwitches.sessionId, session!.id));
    const rows = await recordedDeliveries(setup.database);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "EV-04", occurrenceKey: `EV-04:${setup.taskId}:${proposal!.id}`, refs: { routeSwitchId: proposal!.id }, userId: setup.ownerId });
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: "Mudança pequena.\nEscopo definido." });
  });
});
