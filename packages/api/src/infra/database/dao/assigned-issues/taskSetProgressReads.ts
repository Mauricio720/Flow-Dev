import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { ConsolePlanLog } from "../../../../application/services/tasks-set/planLog";
import { folderOf, newestFirst } from "../../../../application/services/tasks-set/taskSetLoader";
import { readTaskSet } from "../../../../application/services/tasks-set/taskSetReader";
import type { TaskSetFacts } from "../../../../application/services/assigned-issues/workProgressContracts";
import type { CapturedFile } from "../../../../application/database/dao/taskSetReadDao";
import type { Database } from "../../client";
import { taskArtifactVersions, taskArtifacts } from "../../schema";

const MANIFEST = "_tasks.md";
const SPEC = "spec.md";
const SPEC_SKILL = "spec-writer";
const TASK_FILE = /^task_\d{2}\.md$/;
const log = new ConsolePlanLog();
const reportedInvalid = new Set<string>();

type Manifest = CapturedFile & { taskId: string };
type TaskFile = CapturedFile & { taskId: string };
type FolderSelection = { taskId: string; folder: string };

const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");
const namedAs = (name: string) => or(eq(taskArtifacts.relativePath, name), like(taskArtifacts.relativePath, `%/${escapeLike(name)}`));

async function manifests(database: Database, taskIds: string[]): Promise<Manifest[]> {
  return database.selectDistinctOn([taskArtifacts.id], { taskId: taskArtifacts.taskId, artifactId: taskArtifacts.id, path: taskArtifacts.relativePath, version: taskArtifactVersions.version, capturedAt: taskArtifactVersions.capturedAt, content: taskArtifactVersions.content }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(and(inArray(taskArtifacts.taskId, taskIds), namedAs(MANIFEST))).orderBy(taskArtifacts.id, desc(taskArtifactVersions.version));
}

async function folderFiles(database: Database, selections: FolderSelection[], taskIds: string[]) {
  const filters = selections.map(({ taskId, folder }) => and(eq(taskArtifacts.taskId, taskId), sql`starts_with(${taskArtifacts.relativePath}, ${folder === "" ? "" : `${folder}/`}::text)`));
  const rows = await database.selectDistinctOn([taskArtifacts.id], { taskId: taskArtifacts.taskId, artifactId: taskArtifacts.id, path: taskArtifacts.relativePath, version: taskArtifactVersions.version, capturedAt: taskArtifactVersions.capturedAt, content: taskArtifactVersions.content }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(and(inArray(taskArtifacts.taskId, taskIds), filters.length ? or(...filters) : sql`false`)).orderBy(taskArtifacts.id, desc(taskArtifactVersions.version));
  return rows;
}

async function specTaskIds(database: Database, taskIds: string[]) {
  const rows = await database.selectDistinct({ taskId: taskArtifacts.taskId }).from(taskArtifacts).innerJoin(taskArtifactVersions, eq(taskArtifactVersions.artifactId, taskArtifacts.id)).where(and(inArray(taskArtifacts.taskId, taskIds), namedAs(SPEC), eq(taskArtifactVersions.skill, SPEC_SKILL)));
  return new Set(rows.map((row) => row.taskId));
}

function selectedManifests(rows: Manifest[], taskIds: string[]) {
  const grouped = new Map<string, Manifest[]>();
  for (const row of rows) grouped.set(row.taskId, [...(grouped.get(row.taskId) ?? []), row]);
  return new Map(taskIds.map((taskId) => [taskId, newestFirst(grouped.get(taskId) ?? [])]));
}

function taskSetFact(manifest: Manifest, others: Manifest[], files: TaskFile[]): TaskSetFacts {
  const folder = folderOf(manifest.path);
  const source = { folder, manifest: { artifactId: manifest.artifactId, version: manifest.version, content: manifest.content }, files: files.filter((file) => file.taskId === manifest.taskId && file.path.startsWith(folder ? `${folder}/` : "") && TASK_FILE.test(file.path.slice(folder ? folder.length + 1 : 0))), otherFolders: others.map((item) => folderOf(item.path)) };
  const set = readTaskSet(source);
  if (set.problem !== null) {
    const key = `${manifest.taskId}:${manifest.artifactId}:${manifest.version}`;
    if (!reportedInvalid.has(key)) {
      reportedInvalid.add(key);
      log.manifestInvalid({ folder, reason: set.problem });
    }
    return { readable: false };
  }
  return { readable: true, completed: set.tasks.filter((task) => task.status === "completed").length, total: set.tasks.length };
}

export async function readTaskSetProgress(database: Database, taskIds: string[]) {
  const allManifests = await manifests(database, taskIds);
  const grouped = selectedManifests(allManifests, taskIds);
  const selections = taskIds.flatMap((taskId) => grouped.get(taskId)?.[0] ? [{ taskId, folder: folderOf(grouped.get(taskId)![0]!.path) }] : []);
  const [files, specs] = await Promise.all([folderFiles(database, selections, taskIds), specTaskIds(database, taskIds)]);
  return new Map(taskIds.map((taskId) => {
    const versions = grouped.get(taskId) ?? [];
    const manifest = versions[0];
    return [taskId, { taskSet: manifest ? taskSetFact(manifest, versions.slice(1), files) : null, hasSpec: specs.has(taskId) }];
  }));
}
