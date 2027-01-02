import { afterEach, describe, expect, it } from "vitest";
import { PublicationController } from "../src/controllers/publicationController";
import { createTasksRouter } from "../src/routers/tasks";
import { taskPublications, taskTerminalSessions } from "../src/infra/database/schema";
import { linkTwoTargets, proposeTargets } from "./map-publication-support";
import { publicationRegressionWorld } from "./publication-regression-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("publication waiting for the map reconciliation", () => {
  it("V-10d reports the reason and count of each recorded situation", async () => {
    const world = await publicationRegressionWorld();
    const { setup } = world.work;
    const links = await linkTwoTargets(setup);
    expect(await world.stage()).toMatchObject({ blockReason: "map_preparing", mapPendingTargets: 2 });
    const map = await proposeTargets(setup, links.map((link) => link.id));
    expect(await world.stage()).toMatchObject({ available: false, blockReason: "map_pending", mapPendingTargets: 2 });
    await map.decide(links[0]!.id);
    expect(await world.stage()).toMatchObject({ blockReason: "map_pending", mapPendingTargets: 1 });
    await map.conclude();
    expect(await world.stage()).toMatchObject({ available: true, blockReason: null, mapPendingTargets: 0 });
  });

  it("V-10d reports a failed proposal without targets proposed", async () => {
    const world = await publicationRegressionWorld();
    const links = await linkTwoTargets(world.work.setup);
    const map = await proposeTargets(world.work.setup, [links[0]!.id]);
    const run = await map.dao.createRun({ ...map.runInput, linkIds: [links[1]!.id] });
    await map.dao.finishRun({ id: run!.id, state: "failed", reason: "Limite de uso", revision: run!.revision });
    expect(await world.stage()).toMatchObject({ blockReason: "map_failed", mapPendingTargets: 2 });
  });

  it("V-10e refuses a direct start and creates neither publication nor session", async () => {
    const world = await publicationRegressionWorld();
    const { setup } = world.work;
    await linkTwoTargets(setup);
    const controller = new PublicationController({ service: world.service, authorization: { requireRead: async () => ({} as never), requireOperate: async () => ({} as never) } });
    const caller = createTasksRouter(undefined, undefined, { publication: controller }).createCaller({ principal: { userId: setup.ownerId, sessionId: setup.sessionId }, requestId: "publication-map" });
    const sessionsBefore = await setup.database.select().from(taskTerminalSessions);
    await expect(caller.publication.start({ ...world.scope, requestKey: crypto.randomUUID(), baseBranch: "main", choice: { agent: "claude", model: "opus", effort: "max" } })).rejects.toMatchObject({ cause: { reason: "publication_unavailable", fieldErrors: { blockReason: "map_preparing" } } });
    expect(await setup.database.select().from(taskPublications)).toHaveLength(0);
    expect(await setup.database.select().from(taskTerminalSessions)).toHaveLength(sessionsBefore.length);
  });

  it("V-10f publishes an unlinked issue as before", async () => {
    const world = await publicationRegressionWorld();
    expect(await world.stage()).toMatchObject({ available: true, blockReason: null, mapPendingTargets: 0 });
    await expect(world.service.start(world.startInput())).resolves.toMatchObject({ state: "publishing" });
  });

  it("V-10f does not block an opened pull request without a newer Regression", async () => {
    const world = await publicationRegressionWorld();
    const { setup } = world.work;
    await linkTwoTargets(setup);
    await setup.database.insert(taskPublications).values({ ...world.scope, hostId: world.hostId, startedBy: setup.ownerId, requestKey: crypto.randomUUID(), agent: "claude", model: "opus", effort: "max", branch: "flow/issue-41", baseBranch: "main", issueReference: "closes", state: "opened", prUrl: "https://github.com/acme/app/pull/57", finishedAt: new Date() });
    expect(await world.stage()).toMatchObject({ blockReason: null, mapPendingTargets: 0 });
  });
});
