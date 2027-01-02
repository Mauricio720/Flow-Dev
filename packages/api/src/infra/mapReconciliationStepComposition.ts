import type { Database } from "./database/client";
import type { WorkerParts } from "./sessionWorkerParts";
import { DrizzleMapReconciliationDao } from "./database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { DrizzleMapProposalTriggerDao } from "./database/dao/map-reconciliation/drizzleMapProposalTriggerDao";
import { DrizzleReviewCycleDao } from "./database/dao/review/drizzleReviewCycleDao";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { createWorkCodeService } from "./workCodeComposition";
import { MapProposalTriggerStep } from "../application/services/map-reconciliation/mapProposalTriggerStep";
import { DrizzleTerminalSessionDao } from "./database/dao/terminal/drizzleTerminalSessionDao";
import { createTerminalLauncher } from "./terminalComposition";
import { MapProposalContextLoader } from "./map-reconciliation/mapProposalContextLoader";
import { launchMapProposal } from "../application/services/map-reconciliation/mapProposalLaunch";
import { MapProposalReadStep } from "../application/services/map-reconciliation/mapProposalReadStep";
import { MapProposalLog } from "../application/services/map-reconciliation/mapProposalLog";
import { FsMapProposalReportFiles } from "./map-reconciliation/fsMapProposalReportFiles";
import { parseMapProposalReport } from "./map-reconciliation/mapProposalReport";
import { MapProposalReadContextLoader } from "./map-reconciliation/mapProposalReadContextLoader";
import { MapAutoConclusion } from "../application/services/map-reconciliation/mapAutoConclusion";
import { MapReconciliationLog } from "../application/services/map-reconciliation/mapReconciliationLog";

export function buildMapProposalTriggerStep(database: Database, parts: WorkerParts) {
  const sessions = new DrizzleTerminalSessionDao(database);
  const context = new MapProposalContextLoader(database, sessions);
  const launcher = createTerminalLauncher(database, { hostId: parts.identity.hostId, now: parts.now });
  return new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(database), reviews: new DrizzleReviewCycleDao(database), publications: new DrizzlePublicationDao(database), code: createWorkCodeService(database, parts.identity.hostId), reconciliations: new DrizzleMapReconciliationDao(database), conclusion: buildMapAutoConclusion(parts), launch: async (input) => {
    const loaded = await context.load(input);
    return launchMapProposal({ run: input.run, taskId: input.candidate.taskId, projectId: input.candidate.projectId, actorId: loaded.actorId, prompt: loaded.prompt, dataFile: loaded.dataFile, launcher });
  }, hostId: parts.identity.hostId });
}

export function buildMapProposalReadStep(parts: WorkerParts) {
  const database = parts.database;
  return new MapProposalReadStep({ runs: new DrizzleMapReconciliationDao(database), sessions: parts.reviewCycles, controls: parts.control, files: new FsMapProposalReportFiles(), parse: parseMapProposalReport, context: new MapProposalReadContextLoader(database), log: new MapProposalLog(parts.log), conclusion: buildMapAutoConclusion(parts), hostId: parts.identity.hostId, now: parts.now });
}

function buildMapAutoConclusion(parts: WorkerParts) {
  const code = createWorkCodeService(parts.database, parts.identity.hostId);
  return new MapAutoConclusion({ reconciliations: new DrizzleMapReconciliationDao(parts.database), currentCode: (scope) => code.current(scope), log: new MapReconciliationLog(parts.log), now: parts.now });
}
