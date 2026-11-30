import { describe, expect, it } from "vitest";
import { PlanRunCompleter } from "../src/application/services/plan-run/planRunCompleter";
import { createWorkNotificationRecorder } from "../src/application/services/notifications/workNotificationRecorder";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleNotificationDeliveryDao } from "../src/infra/database/dao/notifications/drizzleNotificationDeliveryDao";
import { DrizzlePlanRunDao } from "../src/infra/database/dao/plans/drizzlePlanRunDao";
import { taskSessionPlanRuns, taskSessionPlans } from "../src/infra/database/schema";
import { silentLog } from "./plan-run-support";
import { publishedTask } from "./planning-support";
import { closeTaskFixture } from "./task-api-support";

async function seedRunningRun(setup: Awaited<ReturnType<typeof publishedTask>>) {
  const planId = crypto.randomUUID();
  await setup.database.insert(taskSessionPlans).values({ id: planId, taskId: setup.taskId, tasksFolder: "docs/tasks", manifestVersion: 1, updatedBy: setup.ownerId });
  await setup.database.insert(taskSessionPlanRuns).values({ planId, hostId: "host", startedBy: setup.ownerId, state: "running", requestKey: crypto.randomUUID() });
  return (await new DrizzlePlanRunDao(setup.database).findByPlan(planId))!;
}

describe("notification recording failures", () => {
  it("completes a plan run when the delivery insert fails and logs the failure", async () => {
    const setup = await publishedTask();
    try {
      const run = await seedRunningRun(setup);
      const logged: Array<Record<string, unknown>> = [];
      const failing = Object.assign(new DrizzleNotificationDeliveryDao(setup.database), { insertIgnoringDuplicate: async () => { throw new Error("database offline"); } });
      const recorder = createWorkNotificationRecorder({ deliveries: failing, claims: new DrizzleIssueClaimDao(setup.database), clock: () => new Date(), log: (entry) => logged.push(entry) });
      const completer = new PlanRunCompleter({ worker: { openItemSessionIds: async () => [] }, runs: new DrizzlePlanRunDao(setup.database), controls: { requestEnd: async () => undefined }, now: () => new Date(), log: silentLog, notifications: recorder });
      await expect(completer.complete(run)).resolves.toBeUndefined();
      const [stored] = await setup.database.select().from(taskSessionPlanRuns);
      expect(stored).toMatchObject({ state: "completed", currentItemId: null, currentSessionId: null });
      expect(logged).toEqual([{ event: "notification_record_failed", kind: "EV-08", taskId: setup.taskId }]);
    } finally { await closeTaskFixture(); }
  });
});
