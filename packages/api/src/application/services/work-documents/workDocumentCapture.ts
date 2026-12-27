import { posix } from "node:path";
import type { WorkDocumentDao } from "../../database/dao/workDocumentDao";
import type { CapturedVersion, CaptureNotificationPoints } from "../notifications/captureNotificationPoints";
import { isCriteriaPath } from "../terminal/criteriaBlock";
import type { RequestFailureLog, WorkDocumentRequester } from "./workDocumentRequester";
import { isPlanFile, isTaskFile, PLANNING_SKILL } from "./plannedVersion";

type Dependencies = { works: Pick<WorkDocumentDao, "sessionWork" | "specIds" | "criteriaIds" | "plannedTaskIds">; requester: Pick<WorkDocumentRequester, "request">; log: RequestFailureLog };

const CAPTURE_FAILURE = "work_document_capture_failed";

export function createWorkDocumentCapture(deps: Dependencies): CaptureNotificationPoints {
  return { afterCapture: async ({ sessionId, created }) => {
    if (!created.length) return;
    try {
      await requestCaptured(deps, sessionId, created);
    } catch (error) {
      deps.log({ event: CAPTURE_FAILURE, kind: "capture", taskId: "", error: error instanceof Error ? error.name : typeof error });
    }
  } };
}

async function requestCaptured({ works, requester }: Dependencies, sessionId: string, created: CapturedVersion[]) {
  const work = await works.sessionWork(sessionId);
  if (!work) return;
  const { projectId, taskId } = work;
  const paths = created.map(({ path }) => path);
  for (const id of await works.specIds(taskId, paths)) await requester.request(projectId, { kind: "spec", taskId, id });
  for (const id of await works.criteriaIds(taskId, paths.filter(isCriteriaPath))) await requester.request(projectId, { kind: "criteria", taskId, id });
  const planned = created.filter(isPlannedVersion).map(({ path }) => path);
  if (!planned.length) return;
  await requester.request(projectId, { kind: "tasks", taskId });
  const taskPaths = planned.filter((path) => isTaskFile(posix.basename(path)));
  for (const id of await works.plannedTaskIds(taskId, taskPaths)) await requester.request(projectId, { kind: "task", taskId, id });
}

function isPlannedVersion({ path, skill }: CapturedVersion) {
  return skill === PLANNING_SKILL && isPlanFile(posix.basename(path));
}
