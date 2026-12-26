import { desc, eq, sql } from "drizzle-orm";
import { buildAutomationStep } from "../src/infra/automationStepComposition";
import { buildWorkerParts } from "../src/infra/sessionWorkerParts";
import { DrizzleSessionHostDao } from "../src/infra/database/dao/terminal/drizzleSessionHostDao";
import { taskReviewCycles } from "../src/infra/database/schema";
import { AutomationGuards } from "../src/application/services/automation/automationGuards";
import { AutomationSituationReader } from "../src/application/services/automation/automationSituation";
import { DrizzleAutomationSituationDao } from "../src/infra/database/dao/automation/drizzleAutomationSituationDao";
import { createWorkCodeService } from "../src/infra/workCodeComposition";
import { TaskSetLoader } from "../src/application/services/tasks-set/taskSetLoader";
import { DrizzleTaskSetReadDao } from "../src/infra/database/dao/artifacts/drizzleTaskSetReadDao";
import { DrizzleIssueClaimDao } from "../src/infra/database/dao/assigned-issues/drizzleIssueClaimDao";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleWorkMachineDao } from "../src/infra/database/dao/machines/drizzleWorkMachineDao";
import { automationRow, engineAutomation } from "./automation-engine-support";
import { automationWorld, HOME_MACHINE, TASK_IDS } from "./automation-world-support";
import { RecordingLog } from "./session-worker-support";

const DONE = Object.fromEntries(TASK_IDS.map((id) => [id, "completed"]));
type World = Awaited<ReturnType<typeof automationWorld>>;

export async function composedStepWorld(values: Parameters<typeof engineAutomation>[1] | null, options: Parameters<typeof automationWorld>[0] = { statuses: DONE, items: null }) {
  const world = await automationWorld(options);
  const automation = values === null ? null! : await engineAutomation(world, values);
  const { database } = world.setup;
  await new DrizzleSessionHostDao(database).beat({ hostId: HOME_MACHINE, workerId: "worker-1", heartbeatAt: new Date() });
  const log = new RecordingLog();
  const step = buildAutomationStep(buildWorkerParts(database, { env: world.harness.env, hostId: HOME_MACHINE, tools: { has: async () => true }, log }));
  const cycles = () => database.select().from(taskReviewCycles).orderBy(desc(taskReviewCycles.startedAt));
  const changeCycle = (id: string, change: Partial<typeof taskReviewCycles.$inferInsert>) => database.update(taskReviewCycles).set(change).where(eq(taskReviewCycles.id, id));
  const resume = async () => world.controller.resume(world.actor, { ...world.scope, revision: (await automationRow(world)).revision });
  return { ...world, automation, step, log, cycles, changeCycle, resume };
}

export async function seedStageCycle(world: Pick<World, "setup">, values: Partial<typeof taskReviewCycles.$inferInsert>) {
  const agents = { reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "opus", executorEffort: "max" };
  const base = { taskId: world.setup.taskId, projectId: world.setup.project.id, hostId: HOME_MACHINE, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID(), tasksFolder: "docs/specs/login", partial: false, state: "accepted", ...agents };
  const [cycle] = await world.setup.database.insert(taskReviewCycles).values({ ...base, ...values }).returning();
  return cycle!;
}

export async function onReservation(world: Pick<World, "setup">, statement: string) {
  await world.setup.database.execute(sql.raw(`create function flow_after_reservation() returns trigger language plpgsql as $$ begin ${statement}; return new; end $$`));
  await world.setup.database.execute(sql.raw("create trigger flow_after_reservation after update on task_automations for each row when (new.sequence > old.sequence) execute function flow_after_reservation()"));
}

export function composedGuards(world: Pick<World, "setup">) {
  const { database } = world.setup;
  const situations = new AutomationSituationReader(new DrizzleAutomationSituationDao(database), createWorkCodeService(database, HOME_MACHINE), new TaskSetLoader(new DrizzleTaskSetReadDao(database)));
  const checks = { claims: new DrizzleIssueClaimDao(database), planning: new DrizzleTerminalSessionDao(database), machines: new DrizzleWorkMachineDao(database) };
  return new AutomationGuards(situations, HOME_MACHINE, checks);
}
