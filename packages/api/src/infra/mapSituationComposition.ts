import { asc, eq } from "drizzle-orm";
import { MapReconciliationReader, type MapSituationSource } from "../application/services/map-reconciliation/mapReconciliationReader";
import { reconciliationRequired } from "../application/services/map-reconciliation/reconciliationRules";
import type { Database } from "./database/client";
import { DrizzleMapReconciliationDao } from "./database/dao/map-reconciliation/drizzleMapReconciliationDao";
import { DrizzlePublicationDao } from "./database/dao/publication/drizzlePublicationDao";
import { DrizzleReviewCycleDao } from "./database/dao/review/drizzleReviewCycleDao";
import { taskMapLinks } from "./database/schema";
import { createWorkCodeService } from "./workCodeComposition";

export function mapRequirementReader(database: Database) {
  const publications = new DrizzlePublicationDao(database);
  const reviews = new DrizzleReviewCycleDao(database);
  return async ({ taskId }: { taskId: string }) => {
    const links = await database.select({ id: taskMapLinks.id }).from(taskMapLinks).where(eq(taskMapLinks.taskId, taskId)).orderBy(asc(taskMapLinks.createdAt), asc(taskMapLinks.id));
    if (!links.length) return { required: false, linkIds: [] };
    const [opened, regression] = await Promise.all([publications.lastOpenedForTask(taskId), reviews.findLatestByKind(taskId, "regression")]);
    const required = reconciliationRequired({ hasLinks: true, lastOpenedAt: opened ? opened.finishedAt ?? opened.startedAt : null, regressionEndedAt: regression?.endedAt ?? null });
    return { required, linkIds: links.map((link) => link.id) };
  };
}

export function createMapSituation(database: Database, hostId: string): MapSituationSource {
  const requirement = mapRequirementReader(database);
  const code = createWorkCodeService(database, hostId);
  const reader = new MapReconciliationReader(new DrizzleMapReconciliationDao(database), requirement);
  return {
    async situation(input) {
      if (!(await requirement(input)).required) return { state: "not_required", pendingTargets: 0 };
      return reader.situation({ ...input, codeTree: await code.current(input) ?? "" });
    },
  };
}
