import type { PublicationDao, PublicationRecord } from "../../database/dao/publicationDao";
import type { AgentChoice } from "../../terminal/sessionAgentCatalog";
import type { SessionLauncher } from "../terminal/sessionLauncher";
import { TaskError } from "../tasks/taskErrors";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import type { PublicationFinishedEvent } from "./publicationLog";
import { worktreeTargetOf } from "../worktrees/worktreeRules";
import { launchFailedReason } from "./publicationReasons";
import type { StageTask } from "./publicationStageLoader";
import { publicationPrompt, publicationReportPath } from "./publicationPrompt";
import { publicationView } from "./publicationView";
import type { PublicationView } from "./publicationTypes";
import type { WorkNotificationRecorder } from "../notifications/workNotificationRecorder";
import { recordPublicationOutcome } from "./publicationNotification";

export async function launchPublication(input: { record: PublicationRecord; task: StageTask; actorId: string; requestKey: string; choice: AgentChoice; launcher: Pick<SessionLauncher, "launch">; publications: PublicationDao; log: (event: { publicationId: string; taskId: string; sessionId: string | null; agent: string; branchCreated: boolean }) => void; branchCreated: boolean; logFinished: (event: PublicationFinishedEvent) => void; now: () => Date; notifications?: WorkNotificationRecorder }): Promise<PublicationView> {
  try {
    if (!input.task.issue) throw new Error("A Issue do trabalho não está disponível.");
    const folder = input.task.mode === "worktree" && input.task.checkoutRoot ? worktreeTargetOf(input.task.checkoutRoot, input.task.issueNumber!).path : input.task.checkoutPath!;
    const launched = await input.launcher.launch({ actorId: input.actorId, taskId: input.record.taskId, projectId: input.record.projectId, requestKey: input.requestKey, choice: input.choice, purpose: "publish", prompt: publicationPrompt({ issue: { number: input.task.issueNumber!, ...input.task.issue }, folder, branch: input.record.branch, baseBranch: input.record.baseBranch, reference: input.record.issueReference, reportPath: publicationReportPath(input.record.id) }) });
    await input.publications.attachSession({ id: input.record.id, sessionId: launched.session.id, revision: input.record.revision });
    input.log({ publicationId: input.record.id, taskId: input.record.taskId, sessionId: launched.session.id, agent: input.record.agent, branchCreated: input.branchCreated });
    return publicationView({ ...input.record, sessionId: launched.session.id }, input.task.repository)!;
  } catch (error) {
    const reason = launchFailedReason(error instanceof TaskError ? taskErrorMessage(error.reason, error.fieldErrors) : error instanceof Error ? error.message : "erro desconhecido");
    const at = input.now();
    await input.publications.finish({ id: input.record.id, revision: input.record.revision, state: "blocked", prUrl: null, reason, report: null, at });
    await recordPublicationOutcome({ notifications: input.notifications, record: input.record, outcome: { state: "blocked", prUrl: null, reason } });
    input.logFinished({ publicationId: input.record.id, taskId: input.record.taskId, sessionId: null, state: "blocked", durationMs: Math.max(0, at.getTime() - input.record.startedAt.getTime()), reason: "launch_failed" });
    return publicationView({ ...input.record, state: "blocked", reason, finishedAt: at }, input.task.repository)!;
  }
}
