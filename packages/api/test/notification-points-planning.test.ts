import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotifyingPlanningWorkerDao } from "../src/infra/notifications/notifyingPlanningWorkerDao";
import { DrizzleTaskPlanningWorkerDao } from "../src/infra/database/dao/tasks/drizzleTaskPlanningWorkerDao";
import { TaskPlanningWorkerController } from "../src/controllers/taskPlanningWorkerController";
import { taskPlanningDecisions } from "../src/infra/database/schema";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { closeTaskFixture } from "./task-api-support";
import { FakePlanningGateway, keepSessionAlive, movableClock } from "./planning-provider-fixture";
import { publishedTask, startPlanning, type PlanningSetup } from "./planning-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";

beforeEach(() => vi.spyOn(console, "info").mockImplementation(() => {}));
afterEach(async () => { vi.restoreAllMocks(); await closeTaskFixture(); });

function notifyingWorker(setup: PlanningSetup, gateway: FakePlanningGateway, now: () => Date = () => new Date()) {
  const inner = new DrizzleTaskPlanningWorkerDao(setup.database, now);
  const dao = new NotifyingPlanningWorkerDao({ inner, notifications: realRecorder(setup.database), database: setup.database });
  return new TaskPlanningWorkerController(dao, setup.repositoryAccess, gateway, crypto.randomUUID(), now);
}

const failing = (reason: ConstructorParameters<typeof TaskError>[0]) => () => { throw new TaskError(reason); };

describe("planning notification points", () => {
  it("V-05a records EV-01 for the claim operator when planning ends with a recommended route", async () => {
    const setup = await publishedTask();
    await startPlanning(setup);
    await notifyingWorker(setup, new FakePlanningGateway()).tick();
    const [decision] = await setup.database.select().from(taskPlanningDecisions);
    const [delivery] = await recordedDeliveries(setup.database);
    expect(delivery).toMatchObject({ kind: "EV-01", occurrenceKey: `EV-01:${setup.taskId}:${decision!.id}`, refs: { decisionId: decision!.id }, content: { projectName: setup.project.name, issueNumber: 41, issueTitle: "Título", detail: { kind: "text", text: `Rota recomendada: ${decision!.recommendedRoute}\n${decision!.reasons.join("\n")}` } }, userId: setup.ownerId, taskId: setup.taskId });
  });

  it("V-05b records EV-12 once when planning fails without a retry scheduled", async () => {
    const setup = await publishedTask();
    await startPlanning(setup);
    await notifyingWorker(setup, new FakePlanningGateway(failing("planning_invalid_output"))).tick();
    const rows = await recordedDeliveries(setup.database);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: "EV-12", userId: setup.ownerId, taskId: setup.taskId });
    expect(rows[0]!.refs).toEqual({ operationId: expect.any(String) });
    expect(rows[0]!.content.detail).toEqual({ kind: "text", text: expect.any(String) });
  });

  it("V-05c records nothing while a transient failure is only requeued", async () => {
    const setup = await publishedTask();
    await keepSessionAlive(setup);
    await startPlanning(setup);
    const clock = movableClock();
    await notifyingWorker(setup, new FakePlanningGateway(failing("planning_provider_unavailable")), clock.now).tick();
    expect(await recordedDeliveries(setup.database)).toEqual([]);
  });
});
