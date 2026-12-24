import { afterEach, describe, expect, it } from "vitest";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzlePlanRunDao } from "../src/infra/database/dao/plans/drizzlePlanRunDao";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleReviewCycleDao } from "../src/infra/database/dao/review/drizzleReviewCycleDao";
import { taskSessionPlans } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { NOTEBOOK } from "./two-machines-support";
import { workRows } from "./work-machine-rows-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(closeTaskFixture);

const REFUSED = { reason: "work_on_other_machine", fieldErrors: { machine: "casa" } };
const AGENT = { agent: "claude", model: "opus", effort: "max" } as const;

function notebookOwned({ setup }: TransferWorld) {
  return { taskId: setup.taskId, projectId: setup.project.id, hostId: NOTEBOOK, startedBy: setup.ownerId, requestKey: crypto.randomUUID() };
}

async function expectRefusedWithoutChange(world: TransferWorld, insert: () => Promise<unknown>) {
  const before = await workRows(world.setup.database);
  await expect(insert()).rejects.toMatchObject(REFUSED);
  expect(await workRows(world.setup.database)).toEqual(before);
}

describe("V-02g stage inserts verify the owner", () => {
  it("V-02g refuses creating a plan run", async () => {
    const world = await transferWorld();
    const { database, taskId, ownerId } = world.setup;
    const [plan] = await database.insert(taskSessionPlans).values({ taskId, tasksFolder: "docs/specs/login", manifestVersion: 1, updatedBy: ownerId }).returning();
    await expectRefusedWithoutChange(world, () => new DrizzlePlanRunDao(database).create({ planId: plan!.id, hostId: NOTEBOOK, startedBy: ownerId, requestKey: crypto.randomUUID() }));
  });

  it("V-02g refuses restarting a plan run", async () => {
    const world = await transferWorld();
    const run = await world.plan("paused");
    await expectRefusedWithoutChange(world, () => new DrizzlePlanRunDao(world.setup.database).restart({ runId: run.id, revision: run.revision, hostId: NOTEBOOK, startedBy: world.setup.ownerId, requestKey: crypto.randomUUID() }));
  });

  it.each(["review", "qa", "regression"] as const)("V-02g refuses creating a %s cycle", async (kind) => {
    const world = await transferWorld();
    await expectRefusedWithoutChange(world, () => new DrizzleReviewCycleDao(world.setup.database).create({ ...notebookOwned(world), kind, tasksFolder: "docs/specs/login", partial: false, basis: "tasks", criteriaId: null, reviewer: AGENT, executor: AGENT }));
  });

  it("V-02g refuses creating a publication and a manual test guide", async () => {
    const world = await transferWorld();
    const { database, ownerId } = world.setup;
    await expectRefusedWithoutChange(world, () => new DrizzlePublicationDao(database).insertPublishing({ ...notebookOwned(world), ...AGENT, branch: "flow/issue-41", baseBranch: "main", issueReference: "closes" }));
    const { taskId, projectId, hostId } = notebookOwned(world);
    await expectRefusedWithoutChange(world, () => new DrizzleManualTestGuideDao(database).insert({ ...AGENT, taskId, projectId, hostId, actorId: ownerId, trigger: "tasks_completed", state: "queued", sourceSessionId: null, sourceCycleId: null }));
  });
});
