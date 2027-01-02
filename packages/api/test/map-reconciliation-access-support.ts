import { eq } from "drizzle-orm";
import { MapReconciliationService } from "../src/application/services/map-reconciliation/mapReconciliationService";
import { MapReconciliationController } from "../src/controllers/mapReconciliationController";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { createMapReconciliationRouter } from "../src/routers/mapReconciliation";
import { taskMapProposals, taskMapProposalRuns, taskPublicationAttempts } from "../src/infra/database/schema";
import { githubResponse, repository } from "./fixture";
import { mapReconciliationWorld } from "./map-reconciliation-support";
import { operatorAuthorization, operatorWorld, seedOperatorClaim } from "./operator-support";
import { seedPublishedIssue } from "./task-api-support";

export async function accessWorld() {
  const { setup, links } = await mapReconciliationWorld();
  await setup.authorize(setup.readerId);
  await seedPublishedIssue(setup);
  const [attempt] = await setup.database.select().from(taskPublicationAttempts);
  const world = operatorWorld();
  await seedOperatorClaim({ database: setup.database, projectId: setup.project.id, taskId: setup.taskId, attemptId: attempt!.id, operatorId: setup.ownerId, world });
  const dao = new DrizzleMapReconciliationDao(setup.database);
  const scope = { projectId: setup.project.id, taskId: setup.taskId };
  const reconciliation = await dao.ensureForTree({ ...scope, codeTree: "tree-a", revisionFrom: 3 });
  await setup.database.insert(taskMapProposals).values(links.map((link) => ({ reconciliationId: reconciliation.id, linkId: link.id })));
  const controller = new MapReconciliationController(new MapReconciliationService(dao), operatorAuthorization(setup.database, setup.repositoryAccess, world), setup.repositoryAccess, { hostId: "host", agent: "codex", model: "gpt-6.1", effort: "high" }, async () => "tree-a");
  const caller = (userId: string) => createMapReconciliationRouter(controller).createCaller({ principal: { userId, sessionId: setup.sessionId }, requestId: "map-access" });
  const stored = () => dao.read({ ...scope, codeTree: "tree-a" });
  const archive = () => setup.githubFetcher.mockImplementation(async (url) => githubResponse(String(url), { ...repository, archived: true }));
  const failActiveRun = () => setup.database.update(taskMapProposalRuns).set({ state: "failed" });
  const decideAll = async () => {
    await failActiveRun();
    await setup.database.update(taskMapProposals).set({ decision: "unchanged", decisionReason: "Conferido" }).where(eq(taskMapProposals.reconciliationId, reconciliation.id));
  };
  return { setup, scope, linkId: links[0]!.id, reconciliationId: reconciliation.id, initial: await stored(), caller, stored, archive, failActiveRun, decideAll };
}

type Caller = ReturnType<Awaited<ReturnType<typeof accessWorld>>["caller"]>;

export function fourActions(api: Caller, world: { scope: { projectId: string; taskId: string }; linkId: string; reconciliationId: string }) {
  const { scope, linkId } = world;
  return {
    decide: () => api.decide({ ...scope, linkId, version: 1, decision: "rejected", reason: "Não" }),
    adjust: () => api.adjust({ ...scope, linkId, version: 2, request: "Confira", requestKey: crypto.randomUUID() }),
    retry: () => api.retry({ ...scope, requestKey: crypto.randomUUID() }),
    conclude: () => api.conclude({ ...scope, version: 1 }),
  };
}
