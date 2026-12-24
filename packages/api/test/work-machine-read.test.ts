import { afterEach, describe, expect, it } from "vitest";
import { taskMachines, taskWorktreeChoices } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { seedArtifact } from "./terminal-execution-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { transferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function casaWorkWithHistory() {
  const world = await transferWorld();
  const session = await world.session({ status: "waiting", tokensInput: 100, tokensCacheRead: 20, tokensCacheWrite: 5, tokensOutput: 7, tokensAt: new Date("2026-12-24T10:00:00.000Z") });
  const artifact = await seedArtifact(world.setup, { path: "docs/specs/login/spec.md", versions: ["spec-writer"] });
  return { ...world, sessionId: session.id, artifactId: artifact.id, scope: scopeOfWork(world.setup) };
}

describe("reading the work of another machine", () => {
  it("V-03a reads work, timeline, documents and consumption from a machine that is not the owner", async () => {
    const { setup, sessionId, artifactId, scope } = await casaWorkWithHistory();
    const notebook = await machineCallers(setup, NOTEBOOK);
    expect((await notebook.work.byTask(scope)).machine).toEqual({ state: "other", name: "casa", version: 1, transferable: true });
    expect(await notebook.tasks.session.timeline({ ...scope, sessionId })).toMatchObject({ control: "stop_only" });
    expect((await notebook.tasks.artifacts.list(scope)).map((artifact) => artifact.id)).toEqual([artifactId]);
    expect(await notebook.tasks.artifacts.get({ ...scope, artifactId })).toMatchObject({ content: "conteudo 1" });
    const [session] = (await notebook.tasks.byId(scope)).execution.sessions;
    expect(session!.tokens).toMatchObject({ total: 132 });
  });

  it("V-03a reads the work as here on the owner and as none without an owner", async () => {
    const { setup, scope } = await casaWorkWithHistory();
    const casa = await machineCallers(setup, CASA);
    expect((await casa.work.byTask(scope)).machine).toEqual({ state: "here", name: "casa", version: 1, transferable: false });
    await setup.database.delete(taskMachines);
    expect((await casa.work.byTask(scope)).machine).toEqual({ state: "none", name: null, version: 0, transferable: false });
  });

  it("V-03g does not offer the transfer to a member who only reads, nor on closed work", async () => {
    const { setup, scope } = await casaWorkWithHistory();
    await setup.authorize(setup.readerId);
    const reader = await machineCallers(setup, NOTEBOOK, setup.readerId);
    expect((await reader.work.byTask(scope)).machine).toMatchObject({ state: "other", transferable: false });
    await setup.database.update(taskWorktreeChoices).set({ mode: "worktree", removedAt: new Date(), removedBy: setup.ownerId });
    const operator = await machineCallers(setup, NOTEBOOK);
    expect((await operator.work.byTask(scope)).machine).toMatchObject({ state: "other", transferable: false });
  });
});
