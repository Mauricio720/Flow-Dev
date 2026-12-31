import { afterEach, describe, expect, it } from "vitest";
import { DrizzleTerminalSessionDao } from "../src/infra/database/dao/terminal/drizzleTerminalSessionDao";
import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import { LocalCheckoutService } from "../src/application/services/projects/localCheckoutService";
import { ExecGitCheckoutInspector } from "../src/infra/terminal/execGitCheckoutInspector";
import { closeCheckoutFixture, clone, setup } from "./local-checkout-support";
import { executionWorld, seedSession } from "./terminal-execution-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { repository } from "./fixture";

afterEach(closeCheckoutFixture);

describe("active checkout sessions are scoped to their machine", () => {
  it("V-08c ignores the same path when its active session belongs to another machine", async () => {
    const world = await executionWorld();
    await seedSession(world, { hostId: CASA, status: "running", runtime: "flow_dev", checkoutPath: "/work/shop" });
    const sessions = new DrizzleTerminalSessionDao(world.setup.database);
    await expect(sessions.hasActiveSessionAtPath({ path: "/work/shop", hostId: NOTEBOOK })).resolves.toBe(false);
    await expect(sessions.hasActiveSessionAtPath({ path: "/work/shop", hostId: CASA })).resolves.toBe(true);
  });

  it("does not treat an interrupted session as occupying the folder", async () => {
    const world = await executionWorld();
    await seedSession(world, { hostId: NOTEBOOK, status: "interrupted", runtime: "flow_dev", checkoutPath: "/work/shop" });
    const sessions = new DrizzleTerminalSessionDao(world.setup.database);
    await expect(sessions.hasActiveSessionAtPath({ path: "/work/shop", hostId: NOTEBOOK })).resolves.toBe(false);
  });

  it("V-08a and V-08b keep each machine's checkout when the other saves or removes its own", async () => {
    const { state, project } = await setup();
    const casaPath = await clone(["git@github.com:acme/private.git"], "casa-shop");
    const notebookPath = await clone(["git@github.com:acme/private.git"], "notebook-shop");
    const casa = serviceFor(state, CASA);
    const notebook = serviceFor(state, NOTEBOOK);
    const actor = { userId: state.member.id };
    await casa.save(actor, { projectId: project.id, path: casaPath });
    await notebook.save(actor, { projectId: project.id, path: notebookPath });
    expect(await casa.get(actor, project.id)).toMatchObject({ path: casaPath, version: 1 });
    expect(await notebook.get(actor, project.id)).toMatchObject({ path: notebookPath, version: 1 });
    await notebook.remove(actor, project.id);
    expect(await casa.get(actor, project.id)).toMatchObject({ path: casaPath, version: 1 });
    expect(await notebook.get(actor, project.id)).toBeNull();
  });

  it("V-10h adopts only a valid unassigned checkout and leaves an invalid one unassigned", async () => {
    const { state, project } = await setup();
    const path = await clone(["git@github.com:acme/private.git"]);
    const legacy = new DrizzleLocalCheckoutDao(state.database);
    await legacy.save({ userId: state.member.id, projectId: project.id, path, verifiedAt: new Date() });
    const notebook = serviceFor(state, NOTEBOOK);
    expect(await notebook.get({ userId: state.member.id }, project.id)).toMatchObject({ path, version: 1 });
    expect(await legacy.findUnassigned(state.member.id, project.id)).toBeNull();
    expect(await new DrizzleLocalCheckoutDao(state.database, CASA).find(state.member.id, project.id)).toBeNull();
    const invalidProject = await state.project({ ...repository, githubId: "203", nodeId: "R_203", name: "other" }, "Invalid");
    await state.permissions.assign(state.member.id, invalidProject.id, state.admin.id);
    await legacy.save({ userId: state.member.id, projectId: invalidProject.id, path: "/missing/checkout", verifiedAt: new Date() });
    expect(await serviceFor(state, CASA).get({ userId: state.member.id }, invalidProject.id)).toBeNull();
    expect(await legacy.findUnassigned(state.member.id, invalidProject.id)).toMatchObject({ path: "/missing/checkout" });
  });
});

function serviceFor(state: Awaited<ReturnType<typeof setup>>["state"], hostId: string) {
  return new LocalCheckoutService({ checkouts: new DrizzleLocalCheckoutDao(state.database, hostId), inspector: new ExecGitCheckoutInspector(), projects: state.dao, permissions: state.permissions });
}
