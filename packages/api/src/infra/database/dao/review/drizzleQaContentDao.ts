import { and, asc, desc, eq, inArray, like } from "drizzle-orm";
import type { QaContentDao, QaImageSummary } from "../../../../application/database/dao/qaContentDao";
import type { Database } from "../../client";
import { ARTIFACT_FAILURE_MESSAGES } from "../../../../application/services/terminal/artifactFailureCopy";
import { taskArtifactVersions, taskArtifacts, taskQaImages, taskReviewCycles, taskReviewRounds } from "../../schema";

export class DrizzleQaContentDao implements QaContentDao {
  constructor(private readonly database: Database) {}

  async roundContent(input: Parameters<QaContentDao["roundContent"]>[0]) {
    const [cycle] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, "qa"))).limit(1);
    if (!cycle) return null;
    const [round] = await this.database.select({ id: taskReviewRounds.id, reportPath: taskReviewRounds.reportPath, reportVersionId: taskReviewRounds.reportVersionId }).from(taskReviewRounds).where(and(eq(taskReviewRounds.cycleId, cycle.id), eq(taskReviewRounds.number, input.round))).limit(1);
    if (!round) return null;
    const markdown = await this.reportMarkdown(input.taskId, round.reportPath, round.reportVersionId);
    const [artifact] = round.reportPath && !round.reportVersionId ? await this.database.select({ failure: taskArtifacts.lastFailure }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, input.taskId), eq(taskArtifacts.relativePath, round.reportPath))).limit(1) : [];
    const images = await this.database.select({ sourcePath: taskQaImages.sourcePath, imageId: taskQaImages.id, failure: taskQaImages.failure }).from(taskQaImages).where(and(eq(taskQaImages.roundId, round.id), eq(taskQaImages.taskId, input.taskId), eq(taskQaImages.projectId, input.projectId))).orderBy(asc(taskQaImages.createdAt), asc(taskQaImages.sourcePath));
    return { reportPath: round.reportPath, markdown, tooLarge: artifact?.failure === ARTIFACT_FAILURE_MESSAGES.too_large, images: images.map((image) => ({ ...image, failure: image.failure as QaImageSummary["failure"] })) };
  }

  async planDocuments(input: Parameters<QaContentDao["planDocuments"]>[0]) {
    const [cycle] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, "qa"))).limit(1);
    if (!cycle) return null;
    const rounds = await this.database.select({ sessionId: taskReviewRounds.reviewSessionId }).from(taskReviewRounds).where(eq(taskReviewRounds.cycleId, cycle.id));
    const sessions = rounds.flatMap(({ sessionId }) => sessionId ? [sessionId] : []);
    if (sessions.length === 0) return [];
    const rows = await this.database.select({ path: taskArtifacts.relativePath, version: taskArtifactVersions.version, markdown: taskArtifactVersions.content }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(and(eq(taskArtifacts.taskId, input.taskId), eq(taskArtifacts.projectId, input.projectId), inArray(taskArtifactVersions.sessionId, sessions), eq(taskArtifactVersions.skill, "qa-report"), like(taskArtifacts.relativePath, "docs/qa/%.md"))).orderBy(asc(taskArtifacts.relativePath), desc(taskArtifactVersions.version));
    const latest = new Map<string, { path: string; version: number; markdown: string }>();
    for (const row of rows) if (isPlanDocument(row.path) && !latest.has(row.path)) latest.set(row.path, row);
    return [...latest.values()].map(({ path, markdown }) => ({ path, markdown }));
  }

  private async reportMarkdown(taskId: string, path: string | null, versionId: string | null) {
    if (!path || !versionId) return null;
    const [version] = await this.database.select({ content: taskArtifactVersions.content }).from(taskArtifactVersions).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(and(eq(taskArtifactVersions.id, versionId), eq(taskArtifacts.taskId, taskId), eq(taskArtifacts.relativePath, path))).limit(1);
    return version?.content ?? null;
  }
}

function isPlanDocument(path: string) {
  return path.startsWith("docs/qa/") && !["docs/qa/etapa.md"].includes(path) && !path.startsWith("docs/qa/reports/") && !path.startsWith("docs/qa/evidence/");
}
