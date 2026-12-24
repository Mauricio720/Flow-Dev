import { afterEach, describe, expect, it } from "vitest";
import { createSessionControllers } from "../src/infra/sessionInteractionComposition";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { taskTerminalMessages } from "../src/infra/database/schema";
import { DrizzleSessionRequestDao } from "../src/infra/database/dao/terminal/drizzleSessionRequestDao";
import { closeTaskFixture } from "./task-api-support";
import { executionWorld, seedSession } from "./terminal-execution-support";
import { CASA, NOTEBOOK } from "./two-machines-support";

afterEach(closeTaskFixture);

describe("session actions bound to the owning machine", () => {
  it("V-02a refuses sending a message from another machine before inserting it", async () => {
    const world = await executionWorld();
    const machine = new DrizzleWorkMachineDao(world.setup.database);
    await machine.claim({ taskId: world.setup.taskId, hostId: CASA, actorId: world.setup.ownerId });
    const session = await seedSession(world, { hostId: CASA, status: "running", runtime: "flow_dev" });
    const authorization = { requireOperate: async () => ({ projectId: world.setup.project.id, taskId: world.setup.taskId, actorId: world.setup.ownerId, sourceSnapshotId: "snapshot", claimRevision: 1 }) };
    const controllers = createSessionControllers(world.setup.database, { workAuthorization: authorization, hostId: NOTEBOOK, now: () => new Date("2026-12-24T12:00:00.000Z") });
    await expect(controllers.interaction.send({ userId: world.setup.ownerId }, { projectId: world.setup.project.id, taskId: world.setup.taskId, sessionId: session.id, content: "Continuar", requestKey: crypto.randomUUID() })).rejects.toMatchObject({ reason: "work_on_other_machine", fieldErrors: { machine: "casa" } });
    const messages = await world.setup.database.select().from(taskTerminalMessages);
    expect(messages).toEqual([]);
  });

  it("V-02a refuses question answers and permission decisions while keeping both requests pending", async () => {
    const world = await executionWorld();
    const machine = new DrizzleWorkMachineDao(world.setup.database);
    await machine.claim({ taskId: world.setup.taskId, hostId: CASA, actorId: world.setup.ownerId });
    const session = await seedSession(world, { hostId: CASA, status: "waiting", runtime: "flow_dev" });
    const requests = new DrizzleSessionRequestDao(world.setup.database);
    const question = await requests.insertRequest({ sessionId: session.id, kind: "question", toolUseId: "question-1", payload: { questions: [{ id: "q1", question: "Continuar?", header: "Confirmação", options: [{ label: "Sim", description: "Sim" }], multiSelect: false }] } });
    const permission = await requests.insertRequest({ sessionId: session.id, kind: "permission", toolUseId: "permission-1", payload: { toolName: "Bash", title: "Executar?", body: "pnpm test", truncated: false, suggestedRule: null, suggestions: [] } });
    const authorization = { requireOperate: async () => ({ projectId: world.setup.project.id, taskId: world.setup.taskId, actorId: world.setup.ownerId, sourceSnapshotId: "snapshot", claimRevision: 1 }) };
    const controllers = createSessionControllers(world.setup.database, { workAuthorization: authorization, hostId: NOTEBOOK });
    const actor = { userId: world.setup.ownerId };
    await expect(controllers.requests.answerQuestion(actor, { projectId: world.setup.project.id, taskId: world.setup.taskId, requestId: question.id, answers: { "Continuar?": { labels: ["Sim"] } } })).rejects.toMatchObject({ reason: "work_on_other_machine", fieldErrors: { machine: "casa" } });
    await expect(controllers.requests.decidePermission(actor, { projectId: world.setup.project.id, taskId: world.setup.taskId, requestId: permission.id, decision: "allow" })).rejects.toMatchObject({ reason: "work_on_other_machine", fieldErrors: { machine: "casa" } });
    expect(await requests.findById(question.id)).toMatchObject({ status: "pending" });
    expect(await requests.findById(permission.id)).toMatchObject({ status: "pending" });
  });

  it("V-03c keeps Telegram request authorization independent of machine ownership", async () => {
    const world = await executionWorld();
    await new DrizzleWorkMachineDao(world.setup.database).claim({ taskId: world.setup.taskId, hostId: CASA, actorId: world.setup.ownerId });
    const session = await seedSession(world, { hostId: CASA, status: "waiting", runtime: "flow_dev" });
    const request = await new DrizzleSessionRequestDao(world.setup.database).insertRequest({ sessionId: session.id, kind: "question", toolUseId: "telegram-question", payload: { questions: [{ id: "q1", question: "Continuar?", header: "Confirmação", options: [{ label: "Sim", description: "Sim" }], multiSelect: false }] } });
    const authorization = { requireOperate: async () => ({ projectId: world.setup.project.id, taskId: world.setup.taskId, actorId: world.setup.ownerId, sourceSnapshotId: "snapshot", claimRevision: 1 }) };
    const telegramRequests = createSessionControllers(world.setup.database, { workAuthorization: authorization, hostId: NOTEBOOK, machineBound: false }).requests;
    await expect(telegramRequests.answerQuestion({ userId: world.setup.ownerId }, { projectId: world.setup.project.id, taskId: world.setup.taskId, requestId: request.id, answers: { q1: { labels: ["Sim"] } } })).resolves.toMatchObject({ status: "answered" });
  });
});
