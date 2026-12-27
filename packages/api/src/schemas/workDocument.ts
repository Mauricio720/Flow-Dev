export const WORK_DOCUMENT_SOURCE = "work-document";
export const WORK_DOCUMENT_KINDS = ["spec", "criteria", "tasks", "task", "report"] as const;

export type WorkDocumentKind = (typeof WORK_DOCUMENT_KINDS)[number];
export type WorkDocumentRef = { kind: "tasks"; taskId: string } | { kind: Exclude<WorkDocumentKind, "tasks">; taskId: string; id: string };

const SEPARATOR = ":";
const UUID_PATTERN = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/;

export function workDocumentRef(document: WorkDocumentRef) {
  const parts = [document.kind, document.taskId, ...("id" in document ? [document.id] : [])];
  return parts.join(SEPARATOR);
}

export function deliveredDocumentRefs(taskId: string) {
  const prefixes = (["spec", "criteria"] as const).map((kind) => `${kind}${SEPARATOR}${taskId}${SEPARATOR}`);
  return { exact: workDocumentRef({ kind: "tasks", taskId }), prefixes };
}

export const SINGLE_TASK_REF_PREFIX = `task${SEPARATOR}`;

export function parseWorkDocumentRef(ref: string): WorkDocumentRef | null {
  const [kind, ...ids] = ref.split(SEPARATOR);
  const [taskId, id] = ids;
  if (!taskId || !ids.every((value) => UUID_PATTERN.test(value))) return null;
  if (kind === "tasks") return ids.length === 1 ? { kind, taskId } : null;
  if (kind !== "spec" && kind !== "criteria" && kind !== "task" && kind !== "report") return null;
  return id && ids.length === 2 ? { kind, taskId, id } : null;
}
