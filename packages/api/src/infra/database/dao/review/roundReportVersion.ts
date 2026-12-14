import { and, eq } from "drizzle-orm";
import type { Database } from "../../client";
import { ARTIFACT_FAILURE_MESSAGES } from "../../../../application/services/terminal/artifactFailureCopy";
import { taskArtifactVersions, taskArtifacts } from "../../schema";

type RoundReport = { taskId: string; path: string | null; versionId: string | null };

export async function roundReportMarkdown(database: Database, report: RoundReport): Promise<string | null> {
  if (!report.path || !report.versionId) return null;
  const [version] = await database.select({ content: taskArtifactVersions.content }).from(taskArtifactVersions).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(and(eq(taskArtifactVersions.id, report.versionId), eq(taskArtifacts.taskId, report.taskId), eq(taskArtifacts.relativePath, report.path))).limit(1);
  return version?.content ?? null;
}

export async function roundReportTooLarge(database: Database, report: RoundReport): Promise<boolean> {
  if (!report.path || report.versionId) return false;
  const [artifact] = await database.select({ failure: taskArtifacts.lastFailure }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, report.taskId), eq(taskArtifacts.relativePath, report.path))).limit(1);
  return artifact?.failure === ARTIFACT_FAILURE_MESSAGES.too_large;
}
