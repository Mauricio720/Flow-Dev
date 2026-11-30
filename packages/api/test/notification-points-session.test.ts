import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { CriteriaService } from "../src/application/services/terminal/criteriaService";
import { RouteSwitchService } from "../src/application/services/terminal/routeSwitchService";
import { DrizzleRouteSwitchDao } from "../src/infra/database/dao/terminal/drizzleRouteSwitchDao";
import { DrizzleSessionMessageDao } from "../src/infra/database/dao/terminal/drizzleSessionMessageDao";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { taskAcceptanceCriteria, taskRouteSwitches, taskTerminalSessions, tasks } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { cycle, workerWorld, type WorkerWorld } from "./session-worker-support";
import { requestsOf } from "./session-interaction-support";
import { criteriaServiceWorld, CRITERIA_PATH, CRITERIA_V1, writeCriteria } from "./criteria-support";
import { sessionValues, world } from "./terminal-tracking-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";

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
    await answer(context, first!.id);
    await cycle(context);
    const requests = await requestsOf(context.setup, sessionId);
    const rows = await recordedDeliveries(context.setup.database);
    expect(requests).toHaveLength(2);
    expect(rows.map((row) => row.occurrenceKey).sort()).toEqual(requests.map((request) => `EV-02:${context.setup.taskId}:${sessionId}:${request.id}`).sort());
  });

  it("V-06b records EV-03 when the acceptance criteria card is created on the direct route", async () => {
    const context = await criteriaServiceWorld();
    await writeCriteria(context.checkout, CRITERIA_V1);
    const service = new CriteriaService({ criteria: context.dao, messages: new DrizzleSessionMessageDao(context.setup.database), capture: context.capture, log: { info: () => {}, error: () => {} }, now: () => new Date(), notifications: realRecorder(context.setup.database) });
    const result = await service.propose({ sessionId: context.session.id, assistantMessageId: crypto.randomUUID(), block: { valid: true, path: CRITERIA_PATH } });
    const [card] = await context.setup.database.select().from(taskAcceptanceCriteria).where(eq(taskAcceptanceCriteria.sessionId, context.session.id));
    expect(result).toEqual({ kind: "proposed", criteriaId: card!.id });
    expect(await recordedDeliveries(context.setup.database)).toEqual([{ kind: "EV-03", occurrenceKey: `EV-03:${context.setup.taskId}:${card!.id}`, refs: { criteriaId: card!.id }, content: { projectName: context.setup.project.name, issueNumber: 41, issueTitle: "Título" }, userId: context.setup.ownerId, taskId: context.setup.taskId }]);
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
  });

  it("V-06g records EV-13 when a work session fails to open", async () => {
    const context = await workerWorld({ script: [{ kind: "fail", detail: "O agente não abriu." }] });
    const sessionId = await context.open();
    await cycle(context);
    const [row] = await context.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, sessionId));
    expect(row!.status).toBe("launch_failed");
    expect((await recordedDeliveries(context.setup.database)).map((delivery) => [delivery.kind, delivery.occurrenceKey, delivery.refs])).toEqual([["EV-13", `EV-13:${context.setup.taskId}:${sessionId}`, { sessionId }]]);
  });
});
