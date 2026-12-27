import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import type { DocumentKey, DocumentWork, ReportKind, WorkDocumentDao } from "../../../../application/database/dao/workDocumentDao";
import { isPlanFile, MANIFEST_NAME, PLANNING_SKILL } from "../../../../application/services/work-documents/plannedVersion";
import type { Database } from "../../client";
import { taskArtifacts, taskArtifactVersions, taskReviewCycles, taskReviewRounds, tasks, taskTerminalSessions } from "../../schema";
import { isCriteriaPath } from "../../../../application/services/terminal/criteriaBlock";
import { DrizzleTaskSetReadDao } from "../artifacts/drizzleTaskSetReadDao";
import { executionReviewReport } from "./executionReviewReport";

const REPORT_KINDS: ReportKind[] = ["review", "qa", "regression"];
const isPlanning = sql`${taskArtifactVersions.skill} = ${PLANNING_SKILL}`;
const planningFirst = [sql`${isPlanning} desc`, sql`case when ${isPlanning} then -${taskArtifactVersions.version} else ${taskArtifactVersions.version} end`];

export class DrizzleWorkDocumentDao implements WorkDocumentDao {
  private readonly sets: DrizzleTaskSetReadDao;

  constructor(private readonly database: Database) {
    this.sets = new DrizzleTaskSetReadDao(database);
  }

  taskInProject({ projectId, taskId }: DocumentWork) {
    return this.sets.taskInProject(projectId, taskId);
  }

  async sessionWork(sessionId: string) {
    const [row] = await this.database.select({ projectId: tasks.projectId, taskId: tasks.id }).from(taskTerminalSessions).innerJoin(tasks, eq(tasks.id, taskTerminalSessions.taskId)).where(eq(taskTerminalSessions.id, sessionId)).limit(1);
    return row ?? null;
  }

  async spec({ taskId, id }: DocumentKey) {
    const isSpec = (await this.sets.specs(taskId)).some((spec) => spec.artifactId === id);
    if (!isSpec) return null;
    const [row] = await this.versions(eq(taskArtifacts.id, id), [desc(taskArtifactVersions.version)]);
    return row ? { path: row.path, content: row.content } : null;
  }

  async specIds(taskId: string, paths: string[]) {
    return (await this.sets.specs(taskId)).filter((spec) => paths.includes(spec.path)).map((spec) => spec.artifactId);
  }

  async plannedTask({ taskId, id }: DocumentKey) {
    const [row] = await this.versions(and(eq(taskArtifacts.id, id), eq(taskArtifacts.taskId, taskId))!, planningFirst);
    const name = row?.path.split("/").at(-1) ?? "";
    return row && isPlanFile(name) && name !== MANIFEST_NAME ? { path: row.path, content: row.content } : null;
  }

  async criteria({ taskId, id }: DocumentKey) {
    const [row] = await this.versions(and(eq(taskArtifacts.id, id), eq(taskArtifacts.taskId, taskId))!, [desc(taskArtifactVersions.version)]);
    return row && isCriteriaPath(row.path) ? { path: row.path, content: row.content } : null;
  }

  criteriaIds(taskId: string, paths: string[]) {
    return this.artifactIds(taskId, paths);
  }

  plannedTaskIds(taskId: string, paths: string[]) {
    return this.artifactIds(taskId, paths);
  }

  private async artifactIds(taskId: string, paths: string[]) {
    if (!paths.length) return [];
    const rows = await this.database.select({ id: taskArtifacts.id }).from(taskArtifacts).where(and(eq(taskArtifacts.taskId, taskId), inArray(taskArtifacts.relativePath, paths))).orderBy(asc(taskArtifacts.relativePath));
    return rows.map(({ id }) => id);
  }

  async plannedFolder(taskId: string, folder: string) {
    const prefix = folder === "" ? "" : `${folder}/`;
    const rows = await this.versions(and(eq(taskArtifacts.taskId, taskId), sql`starts_with(${taskArtifacts.relativePath}, ${prefix}::text)`)!, planningFirst);
    return rows.filter(({ path }) => isPlanFile(path.slice(prefix.length)));
  }

  async report({ taskId, id }: DocumentKey) {
    const belongs = and(eq(taskArtifactVersions.id, id), eq(taskReviewCycles.taskId, taskId), inArray(taskReviewCycles.kind, REPORT_KINDS));
    const [row] = await this.database.select({ kind: taskReviewCycles.kind, path: taskArtifacts.relativePath, content: taskArtifactVersions.content }).from(taskReviewRounds).innerJoin(taskReviewCycles, eq(taskReviewCycles.id, taskReviewRounds.cycleId)).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.id, taskReviewRounds.reportVersionId)).innerJoin(taskArtifacts, eq(taskArtifacts.id, taskArtifactVersions.artifactId)).where(belongs).limit(1);
    return row ? { kind: row.kind as ReportKind, path: row.path, content: row.content } : executionReviewReport(this.database, { taskId, id });
  }

  private versions(filter: SQL, preference: SQL[]) {
    return this.database.selectDistinctOn([taskArtifacts.id], { artifactId: taskArtifacts.id, path: taskArtifacts.relativePath, content: taskArtifactVersions.content }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(filter).orderBy(taskArtifacts.id, ...preference);
  }
}
