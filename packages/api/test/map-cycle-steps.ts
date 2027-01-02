import { eq } from "drizzle-orm";
import { MapAutoConclusion } from "../src/application/services/map-reconciliation/mapAutoConclusion";
import { MapProposalLog } from "../src/application/services/map-reconciliation/mapProposalLog";
import { MapProposalReadStep } from "../src/application/services/map-reconciliation/mapProposalReadStep";
import { MapProposalTriggerStep } from "../src/application/services/map-reconciliation/mapProposalTriggerStep";
import { MapReconciliationLog } from "../src/application/services/map-reconciliation/mapReconciliationLog";
import { DrizzleMapProposalTriggerDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapProposalTriggerDao";
import { DrizzleMapReconciliationDao } from "../src/infra/database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { taskMapProposalRuns } from "../src/infra/database/schema";
import { FsMapProposalReportFiles } from "../src/infra/map-reconciliation/fsMapProposalReportFiles";
import { MapProposalContextLoader } from "../src/infra/map-reconciliation/mapProposalContextLoader";
import { MapProposalReadContextLoader } from "../src/infra/map-reconciliation/mapProposalReadContextLoader";
import { cycleActions } from "./map-cycle-actions";
import type { Published } from "./map-cycle-support";
import type { mapReconciliationWorld } from "./map-reconciliation-support";
import { parseMapProposalReport } from "../src/infra/map-reconciliation/mapProposalReport";

export type CycleBase = Pick<Awaited<ReturnType<typeof mapReconciliationWorld>>, "setup" | "links"> & { folder: string; state: { tree: string; approvedTree: string; endedAt: Date; host: string; published: Published; notes: string[] }; prompts: string[]; dataFiles: string[]; ended: string[] };
const quiet = { info: () => {}, error: () => {} };

export function cycleSteps(world: CycleBase) {
  const dao = new DrizzleMapReconciliationDao(world.setup.database);
  const conclusion = new MapAutoConclusion({ reconciliations: dao, currentCode: async () => world.state.tree, log: new MapReconciliationLog(quiet), now: () => new Date() });
  const tick = () => trigger(world, { dao, conclusion }).run();
  const read = () => reader(world, { dao, conclusion }).run();
  return { dao, tick, read, ...cycleActions(world, dao) };
}

type Parts = { dao: DrizzleMapReconciliationDao; conclusion: MapAutoConclusion };

function trigger(world: CycleBase, { dao, conclusion }: Parts) {
  const { database } = world.setup;
  const sessions = { findById: async () => ({ checkoutPath: world.folder, branch: "flow/issue-41", userId: world.setup.ownerId }), approvedPlanning: async () => ({ issue: { number: 41, title: "Cupom", body: "Devolver o cupom" } }) } as never;
  const loader = new MapProposalContextLoader(database, sessions);
  const regression = () => ({ state: "approved", codeTree: world.state.approvedTree, endedAt: world.state.endedAt, executeSessionId: "regression", startedBy: world.setup.ownerId, executor: { agent: "codex", model: "gpt-6.1", effort: "high" } });
  const reconciliations = Object.assign(Object.create(dao), { attachSession: async ({ id }: { id: string }) => { await database.update(taskMapProposalRuns).set({ state: "generating" }).where(eq(taskMapProposalRuns.id, id)); return true; } });
  return new MapProposalTriggerStep({ triggers: new DrizzleMapProposalTriggerDao(database), reviews: { findLatestByKind: async () => regression() as never }, publications: { lastOpenedForTask: async () => world.state.published as never }, code: { current: async () => world.state.tree }, reconciliations, conclusion, hostId: world.state.host, launch: async (input) => { const { prompt, dataFile } = await loader.load(input); world.prompts.push(prompt); world.dataFiles.push(dataFile.content); return "session"; } });
}

function reader(world: CycleBase, { dao, conclusion }: Parts) {
  const turn = { status: "waiting", pending: false, lastTurnEndedAt: new Date(), checkoutPath: world.folder } as never;
  const runs = { listActiveByHost: async (host: string) => (await dao.listActiveByHost(host)).map((run) => ({ ...run, sessionId: run.state === "generating" ? "session" : null })), finishRun: dao.finishRun.bind(dao), saveProposals: dao.saveProposals.bind(dao) };
  return new MapProposalReadStep({ runs, sessions: { sessionTurn: async () => turn }, controls: { requestEnd: async (id: string) => { world.ended.push(id); } }, files: new FsMapProposalReportFiles(), parse: parseMapProposalReport, context: new MapProposalReadContextLoader(world.setup.database), log: new MapProposalLog(quiet), conclusion, hostId: world.state.host, now: () => new Date() });
}
