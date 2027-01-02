import { mapEntities, projectMaps, taskAutomations, taskMapContexts, taskMapLinks, taskMapReconciliations, taskOperations, taskTerminalSessions } from "../src/infra/database/schema";
import { sessionValues, world } from "./terminal-tracking-support";

export async function constraintWorld() {
  const { setup, decisionId } = await world();
  const { database, taskId, ownerId } = setup;
  const [map] = await database.insert(projectMaps).values({ projectId: setup.project.id }).returning();
  const entities = await database.insert(mapEntities).values([{ mapId: map!.id, type: "backend", name: "API" }, { mapId: map!.id, type: "worker", name: "Worker" }]).returning();
  const links = await database.insert(taskMapLinks).values(entities.map((entity) => ({ taskId, mapId: map!.id, entityId: entity.id, operation: "change", intent: "Ajustar", baseRevision: 0, createdByUserId: ownerId, updatedByUserId: ownerId }))).returning();
  const [reconciliation] = await database.insert(taskMapReconciliations).values({ taskId, projectId: setup.project.id, codeTree: "tree-a", revisionFrom: 0 }).returning();
  const [context] = await database.insert(taskMapContexts).values({ taskId, number: 1, contentHash: "a".repeat(64), content: "Contexto" }).returning();
  const values = sessionValues(setup, decisionId, { purpose: "map_reconciliation" });
  const [session] = await database.insert(taskTerminalSessions).values(values).returning();
  const [operation] = await database.insert(taskOperations).values({ taskId, kind: "generate", state: "succeeded", initiatedSessionId: setup.sessionId, baseTaskVersion: 7, baseRevisionId: setup.revisionId }).returning();
  const run = { reconciliationId: reconciliation!.id, request: "Propor", hostId: "host", agent: "codex", model: "gpt-6.1" };
  const proposal = { reconciliationId: reconciliation!.id, linkId: links[0]!.id };
  const automation = (pauseCode: string) => database.insert(taskAutomations).values({ taskId, projectId: setup.project.id, hostId: "host", startedBy: ownerId, state: "paused", stage: "publication", config: { execution: null, review: null, qa: null, regression: null }, stageRules: {}, pauseCode: pauseCode as never, pauseReason: "pendente", requestKey: crypto.randomUUID() }).returning();
  return { setup, database, links, run, proposal, session: values, sessionId: session!.id, operationId: operation!.id, contextId: context!.id, automation };
}
