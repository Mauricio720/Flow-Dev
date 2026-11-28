import { and, eq, gt, or } from "drizzle-orm";
import type { CriteriaRecord, CriteriaTimelineRow } from "../../../../application/database/dao/criteriaDao";
import type { CriteriaStatus } from "../../../../application/terminal/acceptanceCriteria";
import type { Database } from "../../client";
import { taskAcceptanceCriteria, taskArtifactVersions, users } from "../../schema";
import type { ChangeWindow } from "./sessionTimelineQueries";

const DEFAULT_LIMIT = 200;
const criteria = taskAcceptanceCriteria;

export async function capturedCriteriaContent(database: Database, record: Pick<CriteriaRecord, "artifactId" | "artifactVersion">): Promise<string | null> {
  const [row] = await database.select({ content: taskArtifactVersions.content }).from(taskArtifactVersions).where(and(eq(taskArtifactVersions.artifactId, record.artifactId), eq(taskArtifactVersions.version, record.artifactVersion))).limit(1);
  return row?.content ?? null;
}

async function criteriaRows(database: Database, sessionId: string, since?: Date, limit = DEFAULT_LIMIT): Promise<CriteriaTimelineRow[]> {
  const filter = since ? and(eq(criteria.sessionId, sessionId), or(gt(criteria.proposedAt, since), gt(criteria.decidedAt, since))) : eq(criteria.sessionId, sessionId);
  const version = and(eq(taskArtifactVersions.artifactId, criteria.artifactId), eq(taskArtifactVersions.version, criteria.artifactVersion));
  const rows = await database.select({ record: criteria, content: taskArtifactVersions.content, name: users.name, displayName: users.displayName }).from(criteria).innerJoin(taskArtifactVersions, version).leftJoin(users, eq(users.id, criteria.decidedByUserId)).where(filter).orderBy(criteria.proposedAt, criteria.id).limit(limit);
  return rows.map(({ record, content, name, displayName }) => ({ ...record, status: record.status as CriteriaStatus, decidedByName: displayName ?? name, content }));
}

export function latestCriteria(database: Database, sessionId: string) {
  return criteriaRows(database, sessionId);
}

export function changedCriteria(database: Database, window: ChangeWindow) {
  return criteriaRows(database, window.sessionId, window.since, window.limit);
}
