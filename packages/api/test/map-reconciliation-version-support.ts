import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { MapReconciliationController } from "../src/controllers/mapReconciliationController";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { taskMapProposals } from "../src/infra/database/schema";
import { mapReconciliationWorld } from "./map-reconciliation-support";

export async function twoOpenVersions(currentCode: string | null) {
  const { setup, links } = await mapReconciliationWorld();
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const scope = { taskId: setup.taskId, projectId: setup.project.id };
  for (const codeTree of ["tree-a", "tree-b"]) {
    const { id } = await dao.ensureForTree({ ...scope, codeTree, revisionFrom: 3 });
    await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: id, linkId: link.id, outcome: "changed", operations: [], itemVersions: {} })));
  }
  const authorization = { requireRead: async () => {}, requireOperate: async () => {} } as never;
  const repositories = { requireRead: async () => ({ archived: false }), requireWrite: async () => {} } as never;
  const api = new MapReconciliationController(new MapReconciliationService(dao), authorization, repositories, { hostId: "host", agent: "codex", model: "gpt-6.1", effort: "high" }, async () => currentCode);
  const actor = { userId: setup.ownerId, sessionId: setup.sessionId };
  const target = { ...scope, linkId: links[0]!.id, version: 1 };
  const stored = (codeTree: string) => dao.read({ ...scope, codeTree });
  const decide = (decision: "accepted" | "rejected") => api.decide(actor, { ...target, decision, reason: "Não concordo" });
  return { api, actor, scope, target, stored, decide };
}
