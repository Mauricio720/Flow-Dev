import type { PlanRunService } from "../application/services/plan-run/planRunService";
import { DrizzleExecutionPlanDao } from "./database/dao/plans/drizzleExecutionPlanDao";
import { DrizzlePlanRunDao } from "./database/dao/plans/drizzlePlanRunDao";
import type { Database } from "./database/client";

export function automationPlanControls(database: Database, service: PlanRunService) {
  const plans = new DrizzleExecutionPlanDao(database);
  const runs = new DrizzlePlanRunDao(database);
  return {
    pause: (input: { taskId: string; actorId: string }) => changePlan({ plans, runs, service, input, action: "pause" }),
    resume: (input: { taskId: string; actorId: string }) => changePlan({ plans, runs, service, input, action: "resume" }),
  };
}

async function changePlan(input: { plans: DrizzleExecutionPlanDao; runs: DrizzlePlanRunDao; service: PlanRunService; input: { taskId: string; actorId: string }; action: "pause" | "resume" }) {
  const plan = await input.plans.find(input.input.taskId);
  const run = plan ? await input.runs.findByPlan(plan.id) : null;
  const desired = input.action === "pause" ? "running" : "paused";
  if (!run || run.state !== desired) return;
  await input.service[input.action]({ ...input.input, revision: run.revision });
}
