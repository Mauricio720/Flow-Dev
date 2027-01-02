import { MapReconciliationService } from "../application/services/map-reconciliation/mapReconciliationService";
import { MapReconciliationController } from "../controllers/mapReconciliationController";
import { createWorkAuthorization } from "./assignedIssuesComposition";
import { requireDatabase } from "./database/client";
import { DrizzleMapReconciliationDao } from "./database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { machineIdentity } from "./terminal/machineIdentity";
import { createRepositoryAccessService } from "./repositoryAccessFactory";
import { createMachineBoundAuthorization } from "./machineComposition";
import { createWorkCodeService } from "./workCodeComposition";
import { createMapSituation } from "./mapSituationComposition";
import { MapReconciliationLog } from "../application/services/map-reconciliation/mapReconciliationLog";
import { ConsoleSessionLog } from "../application/services/terminal/sessionLog";
import { proposalRemoval, readProposalMap } from "./database/dao/map-reconciliation/mapProposalRemoval";
import { readMapReconciliationView } from "./database/dao/map-reconciliation/mapReconciliationView";

export function createProductionMapReconciliationController() {
  const database = requireDatabase();
  const hostId = machineIdentity();
  const dao = new DrizzleMapReconciliationDao(database);
  const service = new MapReconciliationService(dao, undefined, new MapReconciliationLog(new ConsoleSessionLog()), async (input) => {
    const map = await readProposalMap(database, input);
    return map.snapshot ? proposalRemoval(input.operations, map.snapshot, map.references) : null;
  });
  const situations = createMapSituation(database, hostId);
  const code = createWorkCodeService(database, hostId);
  return new MapReconciliationController(service, createMachineBoundAuthorization(database, { hostId, authorization: createWorkAuthorization(database) }), createRepositoryAccessService(database), { hostId, agent: "codex", model: "gpt-6.1", effort: "high" }, (input) => code.current(input), async (input, record) => readMapReconciliationView(database, { ...input, record, situation: await situations.situation(input) }));
}
