import { afterEach, describe, it, expect } from "vitest";
import { taskAcceptanceCriteria, taskArtifactVersions, taskArtifacts, taskMachines, taskRouteSwitches } from "../src/infra/database/schema";
import { blockedWorld } from "./execution-review-decide-support";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, openInput } from "./terminal-support";
import { CASA, NOTEBOOK } from "./two-machines-support";
import { machineCallers, scopeOfWork } from "./work-machine-routers-support";
import { expectRefusedBy, workRows } from "./work-machine-rows-support";
import { transferWorld, type TransferWorld } from "./work-transfer-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

async function pendingCriteria(world: TransferWorld, sessionId: string) {
  const { database, taskId, project } = world.setup;
  const [artifact] = await database.insert(taskArtifacts).values({ taskId, projectId: project.id, relativePath: "docs/specs/login/criterios.md", latestVersion: 1 }).returning();
  await database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version: 1, skill: "direct-executor", sessionId, content: "CA-01", sha256: "c".repeat(64), byteSize: 5, trigger: "stop" });
  const [criteria] = await database.insert(taskAcceptanceCriteria).values({ taskId, planningDecisionId: world.decisionId, sessionId, path: "docs/specs/login/criterios.md", artifactId: artifact!.id, artifactVersion: 1 }).returning();
  return criteria!;
}

describe("V-02a session decisions from a machine that is not the owner", () => {
  it("V-02a refuses opening a session and creates nothing", async () => {
    const { setup } = await transferWorld();
    const notebook = await machineCallers(setup, NOTEBOOK);
    const before = await workRows(setup.database);
    await expectRefusedBy("casa", notebook.tasks.terminal.open(openInput(setup)));
    expect(await workRows(setup.database)).toEqual(before);
  });

  it("V-02a refuses deciding a route switch and keeps the proposal pending", async () => {
    const world = await transferWorld();
    const session = await world.session({ status: "waiting" });
    const { database, taskId } = world.setup;
    const [proposal] = await database.insert(taskRouteSwitches).values({ taskId, planningDecisionId: world.decisionId, sessionId: session.id, fromRoute: "tech_spec", toRoute: "direct_execution", summary: "Resumo", reasons: ["Motivo"] }).returning();
    const notebook = await machineCallers(world.setup, NOTEBOOK);
    const before = await workRows(database);
    await expectRefusedBy("casa", notebook.tasks.session.decideRouteSwitch({ ...scopeOfWork(world.setup), sessionId: session.id, proposalId: proposal!.id, decision: "confirm", requestKey: crypto.randomUUID() }));
    expect(await workRows(database)).toEqual(before);
  });

  it("V-02a refuses deciding the acceptance criteria and keeps them pending", async () => {
    const world = await transferWorld();
    const session = await world.session({ status: "waiting" });
    const criteria = await pendingCriteria(world, session.id);
    const notebook = await machineCallers(world.setup, NOTEBOOK);
    const before = await workRows(world.setup.database);
    await expectRefusedBy("casa", notebook.tasks.session.decideCriteria({ ...scopeOfWork(world.setup), sessionId: session.id, criteriaId: criteria.id, artifactVersion: 1, decision: "approve", requestKey: crypto.randomUUID() }));
    expect(await workRows(world.setup.database)).toEqual(before);
  });

  it("V-02a refuses accepting and guiding the execution review", async () => {
    const world = await blockedWorld();
    const { setup, session } = world;
    await setup.database.insert(taskMachines).values({ taskId: setup.taskId, hostId: CASA, assignedBy: setup.ownerId });
    const notebook = await machineCallers(setup, NOTEBOOK);
    const before = await workRows(setup.database);
    const decision = { ...scopeOfWork(setup), sessionId: session.id };
    await expectRefusedBy("casa", notebook.tasks.executionReview.accept({ ...decision, requestKey: crypto.randomUUID() }));
    await expectRefusedBy("casa", notebook.tasks.executionReview.guide({ ...decision, requestKey: crypto.randomUUID(), guidance: "Siga" }));
    expect(await workRows(setup.database)).toEqual(before);
  });
});
