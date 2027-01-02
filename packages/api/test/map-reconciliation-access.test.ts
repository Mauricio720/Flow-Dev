import { afterEach, describe, expect, it } from "vitest";
import { closeTaskFixture } from "./task-api-support";
import { accessWorld, fourActions } from "./map-reconciliation-access-support";
import { foreignLinkedIssue } from "./map-foreign-project-support";

afterEach(closeTaskFixture);

const OUTSIDER = "00000000-0000-4000-8000-000000000099";

describe("map reconciliation permissions", () => {
  it("V-12g lets who took the work decide, adjust, retry and conclude", async () => {
    const world = await accessWorld();
    const api = world.caller(world.setup.ownerId);
    expect(await api.get(world.scope)).toMatchObject({ canDecide: true });
    const actions = fourActions(api, world);
    await expect(actions.decide()).resolves.toMatchObject({ decision: "rejected" });
    await expect(actions.adjust()).resolves.toMatchObject({ state: "queued" });
    await world.failActiveRun();
    await expect(actions.retry()).resolves.toMatchObject({ state: "queued" });
    await world.decideAll();
    await expect(actions.conclude()).resolves.toMatchObject({ applied: 0 });
  });

  it("V-12g lets another member read and refuses the four actions", async () => {
    const world = await accessWorld();
    const api = world.caller(world.setup.readerId);
    expect(await api.get(world.scope)).toMatchObject({ canDecide: false, reconciliation: { id: world.reconciliationId } });
    for (const action of Object.values(fourActions(api, world))) await expect(action()).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(await world.stored()).toEqual(world.initial);
  });

  it("V-12h keeps an archived repository read only", async () => {
    const world = await accessWorld();
    world.archive();
    const api = world.caller(world.setup.ownerId);
    expect(await api.get(world.scope)).toMatchObject({ canDecide: false });
    for (const action of Object.values(fourActions(api, world))) await expect(action()).rejects.toMatchObject({ code: "PRECONDITION_FAILED" });
    expect(await world.stored()).toEqual(world.initial);
  });

  it("V-12h refuses who has no access to the project", async () => {
    const world = await accessWorld();
    const api = world.caller(OUTSIDER);
    await expect(api.get(world.scope)).rejects.toMatchObject({ code: "NOT_FOUND" });
    for (const action of Object.values(fourActions(api, world))) await expect(action()).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(await world.stored()).toEqual(world.initial);
  });

  it("V-12h refuses the task and the link of another project", async () => {
    const world = await accessWorld();
    const other = await foreignLinkedIssue(world.setup);
    const api = world.caller(world.setup.ownerId);
    const foreign = { projectId: world.scope.projectId, taskId: other.task.id };
    await expect(api.get(foreign)).rejects.toMatchObject({ code: "NOT_FOUND" });
    for (const action of Object.values(fourActions(api, { ...world, scope: foreign }))) await expect(action()).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(fourActions(api, { ...world, linkId: other.link.id }).decide()).rejects.toMatchObject({ code: "CONFLICT" });
    await expect(fourActions(api, { ...world, linkId: other.link.id }).adjust()).rejects.toMatchObject({ code: "CONFLICT" });
    expect(await world.stored()).toEqual(world.initial);
  });
});
