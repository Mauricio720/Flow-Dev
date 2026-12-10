import { and, asc, desc, eq, inArray, isNotNull, like, lte, or } from "drizzle-orm";
import type { QaContentDao, QaImageSummary } from "../../../../application/database/dao/qaContentDao";
import type { Database } from "../../client";
import { ARTIFACT_FAILURE_MESSAGES } from "../../../../application/services/terminal/artifactFailureCopy";
import { taskArtifactVersions, taskArtifacts, taskQaImages, taskReviewCycles, taskReviewRounds } from "../../schema";

export class DrizzleQaContentDao implements QaContentDao {
  constructor(private readonly database: Database) {}

  async roundContent(input: Parameters<QaContentDao["roundContent"]>[0]) {
    const [cycle] = await this.database.select({ id: taskReviewCycles.id }).from(taskReviewCycles).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, "qa"))).limit(1);
    if (!cycle) return null;
    const [round] = await this.database.select({ id: taskReviewRounds.id, reportPath: taskReviewRounds.reportPath, reportVersionId: taskReviewRounds.reportVersionId, reviewedAt: taskReviewRounds.reviewedAt }).from(taskReviewRounds).where(and(eq(taskReviewRounds.cycleId, cycle.id), eq(taskReviewRounds.number, input.round))).limit(1);
    if (!round) return null;
    const markdown = await this.reportMarkdown(input.taskId, round.reportPath, round.reportVersionId);
    const [artifact] = round.reportPath && !round.reportVersionId ? await this.database.select({ failure: taskArtifacts.lastFailure }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, input.taskId), eq(taskArtifacts.relativePath, round.reportPath))).limit(1) : [];
    const images = await this.database.select({ sourcePath: taskQaImages.sourcePath, imageId: taskQaImages.id, failure: taskQaImages.failure }).from(taskQaImages).where(and(eq(taskQaImages.roundId, round.id), eq(taskQaImages.taskId, input.taskId), eq(taskQaImages.projectId, input.projectId))).orderBy(asc(taskQaImages.createdAt), asc(taskQaImages.sourcePath));
    return { reportPath: round.reportPath, markdown, reviewedAt: round.reviewedAt, tooLarge: artifact?.failure === ARTIFACT_FAILURE_MESSAGES.too_large, images: images.map((image) => ({ ...image, failure: image.failure as QaImageSummary["failure"] })) };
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

  async bugVersionsAt(input: Parameters<QaContentDao["bugVersionsAt"]>[0]) {
    if (input.paths.length === 0) return [];
    const byPath = input.atByPath && or(...input.paths.map((path) => and(eq(taskArtifacts.relativePath, path), lte(taskArtifactVersions.capturedAt, input.atByPath![path] ?? input.at))));
    const captureFilter = byPath ?? lte(taskArtifactVersions.capturedAt, input.at);
    const rows = await this.database.select({ path: taskArtifacts.relativePath, version: taskArtifactVersions.version, markdown: taskArtifactVersions.content }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(and(eq(taskArtifacts.taskId, input.taskId), inArray(taskArtifacts.relativePath, input.paths), captureFilter)).orderBy(asc(taskArtifacts.relativePath), desc(taskArtifactVersions.capturedAt), desc(taskArtifactVersions.version));
    const latest = new Map<string, { path: string; markdown: string }>();
    for (const row of rows) if (!latest.has(row.path)) latest.set(row.path, { path: row.path, markdown: row.markdown });
    return [...latest.values()];
  }

  async verdictRoundsOfCycle(input: Parameters<QaContentDao["verdictRoundsOfCycle"]>[0]) {
    const rows = await this.database.select({ number: taskReviewRounds.number, reviewedAt: taskReviewRounds.reviewedAt, markdown: taskArtifactVersions.content, imageId: taskQaImages.id, sourcePath: taskQaImages.sourcePath, failure: taskQaImages.failure }).from(taskReviewCycles).leftJoin(taskReviewRounds, and(eq(taskReviewRounds.cycleId, taskReviewCycles.id), isNotNull(taskReviewRounds.verdict))).leftJoin(taskArtifactVersions, eq(taskArtifactVersions.id, taskReviewRounds.reportVersionId)).leftJoin(taskQaImages, and(eq(taskQaImages.roundId, taskReviewRounds.id), eq(taskQaImages.taskId, input.taskId), eq(taskQaImages.projectId, input.projectId))).where(and(eq(taskReviewCycles.id, input.cycleId), eq(taskReviewCycles.taskId, input.taskId), eq(taskReviewCycles.projectId, input.projectId), eq(taskReviewCycles.kind, "qa"))).orderBy(asc(taskReviewRounds.number), asc(taskQaImages.sourcePath));
    if (rows.length === 0) return null;
    return groupVerdictRounds(rows);
  }

  private async reportMarkdown(taskId: string, path: string | null, versionId: string | null) {
    if (!path || !versionId) return null;
    const [version] = await this.database.select({ content: taskArtifactVersions.content }).from(taskArtifactVersions).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(and(eq(taskArtifactVersions.id, versionId), eq(taskArtifacts.taskId, taskId), eq(taskArtifacts.relativePath, path))).limit(1);
    return version?.content ?? null;
  }
}

function groupVerdictRounds(rows: { number: number | null; reviewedAt: Date | null; markdown: string | null; imageId: string | null; sourcePath: string | null; failure: string | null }[]) {
  const rounds = new Map<number, { number: number; reviewedAt: Date | null; markdown: string | null; images: QaImageSummary[] }>();
  for (const row of rows) {
    if (row.number === null) continue;
    const round = rounds.get(row.number) ?? { number: row.number, reviewedAt: row.reviewedAt, markdown: row.markdown, images: [] };
    if (row.imageId && row.sourcePath) round.images.push({ sourcePath: row.sourcePath, imageId: row.imageId, failure: row.failure as QaImageSummary["failure"] });
    rounds.set(row.number, round);
  }
  return [...rounds.values()];
}

function isPlanDocument(path: string) {
  return path.startsWith("docs/qa/") && !["docs/qa/etapa.md"].includes(path) && !path.startsWith("docs/qa/reports/") && !path.startsWith("docs/qa/evidence/");
}
