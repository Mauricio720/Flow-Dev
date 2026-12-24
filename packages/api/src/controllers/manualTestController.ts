import { TRPCError } from "@trpc/server";
import type { ManualTestGuideDao, ManualTestGuideRecord } from "../application/database/dao/manualTestGuideDao";
import type { WorktreeChoiceDao } from "../application/database/dao/worktreeChoiceDao";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { PublicationStageLoader } from "../application/services/publication/publicationStageLoader";
import { requireOpenWork, worktreeTargetOf } from "../application/services/worktrees/worktreeRules";
import type { DesktopTestLauncher } from "../application/manual-test/desktopTestLauncher";
import { TerminalUnavailable } from "../application/manual-test/desktopTestLauncher";
import type { SessionLog } from "../application/services/terminal/sessionLog";
import type { SessionPrincipal } from "../context";
import { AssignedIssueError } from "../application/services/assigned-issues/assignedIssueErrors";

export type ManualTestView = {
  latest: { id: string; state: "queued" | "generating" | "ready" | "failed"; reason: string | null; sessionId: string | null };
  ready: { id: string; finishedAt: string; content: string; prepare: { url: string | null; steps: string[] } | null } | null;
  folderAvailable: boolean;
};
type Scope = { projectId: string; taskId: string };
type Deps = { guides: Pick<ManualTestGuideDao, "findLatest" | "findLatestReady">; authorization: Pick<WorkAuthorization, "requireRead" | "requireOperate">; worktrees: Pick<WorktreeChoiceDao, "state">; stages: Pick<PublicationStageLoader, "taskContext">; launcher: DesktopTestLauncher; folderExists(folder: string): Promise<boolean>; log: Pick<SessionLog, "info"> };
const OPERATOR_MESSAGE = "Só a pessoa operadora pode abrir o projeto para testar.";
const FOLDER_MESSAGE = "A pasta do trabalho não existe mais nesta máquina.";
const TERMINAL_MESSAGE = "Não foi possível abrir um terminal nesta máquina.";
const NOT_READY_MESSAGE = "Não há instruções prontas para abrir.";

export class ManualTestController {
  constructor(private readonly deps: Deps) {}

  async get(actor: SessionPrincipal, input: Scope): Promise<ManualTestView | null> {
    await this.deps.authorization.requireRead({ ...input, actorId: actor.userId });
    const latest = await this.deps.guides.findLatest(input.taskId);
    if (!latest) return null;
    const [ready, folder] = await Promise.all([this.deps.guides.findLatestReady(input.taskId), this.folder(input)]);
    return { latest: latestView(latest), ready: readyView(ready), folderAvailable: folder ? await this.deps.folderExists(folder) : false };
  }

  async open(actor: SessionPrincipal, input: Scope) {
    await this.requireOperator(actor, input);
    requireOpenWork(await this.deps.worktrees.state(input.taskId));
    const guide = await this.deps.guides.findLatestReady(input.taskId);
    if (!guide) throw new TRPCError({ code: "PRECONDITION_FAILED", message: NOT_READY_MESSAGE });
    const folder = await this.folder(input);
    if (!folder || !(await this.deps.folderExists(folder))) throw new TRPCError({ code: "PRECONDITION_FAILED", message: FOLDER_MESSAGE });
    const prepare = guide.prepareSteps;
    const steps = prepare?.steps ?? [];
    const url = prepare?.url ?? null;
    const result = await this.launch(folder, steps, url);
    this.deps.log.info("manual_test.open", { guideId: guide.id, steps: steps.length, hasUrl: url !== null, notices: result.notices.join("; ") });
    return { steps, url, notices: result.notices };
  }

  private async requireOperator(actor: SessionPrincipal, input: Scope) {
    try {
      await this.deps.authorization.requireOperate({ ...input, actorId: actor.userId }, { action: "manual_test.start" });
    } catch (error) {
      if (!(error instanceof AssignedIssueError) || error.reason !== "operator_required") throw error;
      this.deps.log.info("manual_test.open_refused", { reason: error.reason });
      throw new TRPCError({ code: "FORBIDDEN", message: OPERATOR_MESSAGE, cause: error });
    }
  }

  private async folder(input: Scope) {
    const task = await this.deps.stages.taskContext(input);
    if (!task) return null;
    if (task.mode === "worktree") return task.checkoutRoot && task.issueNumber ? worktreeTargetOf(task.checkoutRoot, task.issueNumber).path : null;
    return task.checkoutPath;
  }

  private async launch(folder: string, steps: string[], url: string | null) {
    try { return await this.deps.launcher.open({ folder, steps, url }); }
    catch (error) { if (error instanceof TerminalUnavailable) throw new TRPCError({ code: "PRECONDITION_FAILED", message: TERMINAL_MESSAGE, cause: error }); throw error; }
  }
}

function latestView(guide: ManualTestGuideRecord): ManualTestView["latest"] {
  return { id: guide.id, state: guide.state, reason: guide.reason, sessionId: guide.sessionId };
}

function readyView(guide: ManualTestGuideRecord | null): NonNullable<ManualTestView["ready"]> | null {
  if (!guide || guide.content === null) return null;
  return { id: guide.id, finishedAt: (guide.finishedAt ?? guide.createdAt).toISOString(), content: guide.content, prepare: guide.prepareSteps };
}
