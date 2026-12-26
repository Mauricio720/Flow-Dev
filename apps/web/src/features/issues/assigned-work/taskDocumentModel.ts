import type { WorkDocumentRef } from "@flow-dev/api/schemas/workDocument";
import type { ExecutionArtifact } from "./executionContract";
import type { TaskSetData } from "./taskSetContract";
import { isSetReadable } from "./taskSetModel";

export type OpenedArtifact = { taskId: string; set: TaskSetData; artifacts: ExecutionArtifact[]; artifactId: string };

const TASK_FILE_PATTERN = /(?:^|\/)task_\d{2}\.md$/;

export function openedDocument({ taskId, set, artifacts, artifactId }: OpenedArtifact): WorkDocumentRef | null {
  if (isSetReadable(set) && artifactId === set.manifestArtifactId) return { kind: "tasks", taskId };
  const listed = set.tasks.some((task) => task.artifactId === artifactId);
  const path = artifacts.find((artifact) => artifact.id === artifactId)?.path ?? "";
  return listed || TASK_FILE_PATTERN.test(path) ? { kind: "task", taskId, id: artifactId } : null;
}

export function openedVersion({ set, artifacts, artifactId }: Omit<OpenedArtifact, "taskId">) {
  const versions = artifacts.find((artifact) => artifact.id === artifactId)?.versions ?? 0;
  return `${set.manifestVersion}:${versions}`;
}
