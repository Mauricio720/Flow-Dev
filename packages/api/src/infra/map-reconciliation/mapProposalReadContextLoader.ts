import { asc, eq } from "drizzle-orm";
import type { MapProposalReadContext } from "../../application/services/map-reconciliation/mapProposalReadStep";
import type { MapProposalRunRecord, SessionReference } from "../../application/database/dao/mapReconciliationDao";
import type { MapSnapshot } from "../../application/application-map/mapTypes";
import type { MapProposalReport } from "../../application/map-reconciliation/mapProposalReport";
import type { Database } from "../database/client";
import { validateEntityFields } from "../../application/application-map/entityRules";
import { carryableProposals } from "../../application/services/map-reconciliation/priorProposals";
import { DrizzleMapDao } from "../database/dao/application-map/drizzleMapDao";
import { readProposalHistory } from "../database/dao/map-reconciliation/mapProposalHistory";
import { taskMapLinks, taskMapReconciliations } from "../database/schema";
import { FsCheckoutFileReader } from "../terminal/fsCheckoutFileReader";

type Link = typeof taskMapLinks.$inferSelect;

export class MapProposalReadContextLoader {
  constructor(private readonly database: Database, private readonly files = new FsCheckoutFileReader()) {}
  async load(input: { run: MapProposalRunRecord; folder: string; report: MapProposalReport }): Promise<MapProposalReadContext | null> {
    const [reconciliation] = await this.database.select().from(taskMapReconciliations).where(eq(taskMapReconciliations.id, input.run.reconciliationId)).limit(1);
    if (!reconciliation || !input.run.itemReferences.length) return null;
    const [links, snapshot, history] = await Promise.all([this.readLinks(reconciliation.taskId), new DrizzleMapDao(this.database).snapshot(reconciliation.projectId), readProposalHistory(this.database, reconciliation)]);
    if (!snapshot) return null;
    const references = input.run.itemReferences;
    const allTargets = makeTargets(references, links, snapshot);
    const targets = allTargets.filter((target) => input.run.linkIds === null || input.run.linkIds.includes(target.linkId));
    const targetIds = new Set(targets.map((target) => target.id));
    const currentPaths = snapshot.entities.filter((item) => targetIds.has(item.id)).flatMap((item) => item.codeRefs.map((ref) => ref.path));
    const existingFiles = await existingReportFiles({ folder: input.folder, report: input.report, files: this.files, currentPaths });
    const openLinkIds = links.filter((link) => !isRemoved(link, snapshot)).map((link) => link.id);
    const { id, taskId, projectId, codeTree, version } = reconciliation;
    return { scope: { targets, allTargets, references, snapshot, existingFiles }, previous: carryableProposals(history), conclusion: { reconciliation: { id, taskId, projectId, codeTree, version }, openLinkIds, history: () => readProposalHistory(this.database, reconciliation) } };
  }
  private readLinks(taskId: string) {
    return this.database.select().from(taskMapLinks).where(eq(taskMapLinks.taskId, taskId)).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
  }
}

function makeTargets(references: SessionReference[], links: Link[], snapshot: MapSnapshot) {
  return references.flatMap((reference) => {
    const link = links.find((item) => item.id === reference.linkId);
    if (!link) return [];
    const name = snapshot.entities.find((item) => item.id === reference.id)?.name ?? reference.id;
    return [{ alias: reference.alias, kind: reference.kind, id: reference.id, linkId: link.id, operation: link.operation, intent: link.intent, name }];
  });
}

function isRemoved(link: Link, snapshot: MapSnapshot) {
  const id = link.entityId ?? link.connectionId;
  const item = snapshot.entities.find((entity) => entity.id === id) ?? snapshot.connections.find((connection) => connection.id === id);
  return !item || item.removedAt !== null;
}

async function existingReportFiles(input: { folder: string; report: MapProposalReport; files: FsCheckoutFileReader; currentPaths: string[] }) {
  const paths = [...new Set([...input.currentPaths, ...input.report.targets.flatMap((target) => target.operations.flatMap((operation) => operation.op === "create_entity" ? operation.fields.codeRefs.map((item) => item.path) : operation.op === "update_entity" ? operation.set.codeRefs?.map((item) => item.path) ?? [] : []))])];
  const existing = await Promise.all(paths.map(async (path) => await isExistingFile({ ...input, path }) ? [path] : []));
  return existing.flat();
}

async function isExistingFile(input: { folder: string; path: string; files: FsCheckoutFileReader }) {
  if (validateEntityFields({ codeRefs: [{ path: input.path, symbol: null }] }) !== null) return false;
  const result = await input.files.read({ checkoutPath: input.folder, path: input.path });
  return result.kind === "content" || (result.kind === "failed" && result.reason === "too_large");
}
