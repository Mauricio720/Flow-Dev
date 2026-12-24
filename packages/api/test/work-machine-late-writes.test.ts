import { afterEach, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { DrizzleManualTestGuideDao } from "../src/infra/database/dao/drizzleManualTestGuideDao";
import { DrizzleWorkTransferDao } from "../src/infra/database/dao/machines/drizzleWorkTransferDao";
import { DrizzlePlanRunDao } from "../src/infra/database/dao/plans/drizzlePlanRunDao";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { taskArtifactVersions, taskMachines, taskManualTestGuides, taskPublications, taskReviewCycles, taskSessionPlanRuns, taskTerminalSessions, terminalSessionHosts } from "../src/infra/database/schema";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { captured, editWithSkill, writeFileIn } from "./artifact-capture-support";
import { closeTaskFixture } from "./task-api-support";
import { openedSession } from "./terminal-event-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { NOTEBOOK } from "./two-machines-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const SPEC = "docs/specs/login/spec.md";
const LATE_AT = new Date("2026-12-24T18:00:00Z");

async function editedSpec() {
  const world = await openedSession();
  const { database, taskId, ownerId } = world.setup;
  await database.insert(taskMachines).values({ taskId, hostId: machineIdentity(), assignedBy: ownerId }).onConflictDoNothing();
  await database.update(taskTerminalSessions).set({ hostId: machineIdentity() }).where(eq(taskTerminalSessions.id, world.sessionId));
  await writeFileIn(world.clone, SPEC, "# Login");
  await editWithSkill({ send: world.send, clone: world.clone, skill: "spec-writer", path: SPEC });
  return world;
}

async function stagesOf({ setup }: TransferWorld) {
  const { database } = setup;
  return [await database.select().from(taskSessionPlanRuns), await database.select().from(taskReviewCycles), await database.select().from(taskPublications), await database.select().from(taskManualTestGuides)];
}

async function writeLate({ setup }: TransferWorld, stale: { run: { id: string; revision: number }; cycle: { id: string; revision: number }; publication: { id: string; revision: number }; guide: { id: string; revision: number } }) {
  const { database } = setup;
  const guides = new DrizzleManualTestGuideDao(database);
  const run = await new DrizzlePlanRunDao(database).transition({ runId: stale.run.id, revision: stale.run.revision, next: { state: "completed" } });
  const cycle = await new DrizzleReviewCycleWorkerDao(database).transition({ cycleId: stale.cycle.id, revision: stale.cycle.revision, next: { state: "approved", stepRole: "review", round: 1, stepStartedAt: LATE_AT } });
  const publication = await new DrizzlePublicationDao(database).finish({ id: stale.publication.id, revision: stale.publication.revision, state: "opened", prUrl: "https://github.com/acme/private/pull/1", reason: null, report: "status: OPENED", at: LATE_AT });
  const guide = await guides.finishReady({ id: stale.guide.id, revision: stale.guide.revision, content: "guia atrasado", prepare: null });
  return { run, cycle, publication, guide };
}

describe("late writes from the previous owner", () => {
  it("V-07b captures nothing for a work that moved and keeps capturing the works of this machine", async () => {
    const moved = await editedSpec();
    const { database, taskId, ownerId } = moved.setup;
    await database.update(terminalSessionHosts).set({ lastSeenAt: sql`now() - make_interval(secs => 300)` }).where(eq(terminalSessionHosts.hostId, machineIdentity()));
    const outcome = await new DrizzleWorkTransferDao(database).transfer({ taskId, destinationHostId: NOTEBOOK, actorId: ownerId, version: 1, force: true });
    expect(outcome).toMatchObject({ kind: "transferred" });
    await captured(moved, moved.sessionId);
    expect(await database.select().from(taskArtifactVersions)).toEqual([]);
    await closeTaskFixture();
    const kept = await editedSpec();
    expect(await captured(kept, kept.sessionId)).toMatchObject({ created: 1 });
    expect(await kept.setup.database.select().from(taskArtifactVersions)).toHaveLength(1);
  });

  it("V-07c changes no plan, cycle, publication or guide with a revision from before the transfer", async () => {
    const world = await transferWorld();
    const stale = { run: await world.plan("running"), cycle: await world.cycle({ state: "reviewing" }), publication: await world.publication({ state: "publishing" }), guide: await world.guide("generating") };
    await world.silentFor(300);
    const transfer = { taskId: world.setup.taskId, destinationHostId: NOTEBOOK, actorId: world.setup.ownerId, version: 1, force: true };
    expect(await new DrizzleWorkTransferDao(world.setup.database).transfer(transfer)).toMatchObject({ kind: "transferred" });
    const before = await stagesOf(world);
    expect(await writeLate(world, stale)).toEqual({ run: null, cycle: null, publication: false, guide: false });
    expect(await stagesOf(world)).toEqual(before);
  });
});
