import { DEFAULT_SESSION_CHOICE } from "../application/terminal/sessionAgentCatalog";
import { repositoryOf } from "../application/services/projects/localCheckoutService";
import { TaskError } from "../application/services/tasks/taskErrors";
import { openedResult, promptSource } from "../application/services/terminal/terminalOpenSteps";
import { MAX_PROMPT_LENGTH, buildDefaultPrompt } from "../application/services/terminal/terminalPromptBuilder";
import type { SessionPrincipal } from "../context";
import type { OpenInput, OpenRequest, PreflightInput, Scope, TerminalControllerDeps } from "./terminalControllerTypes";

export type { TerminalControllerDeps } from "./terminalControllerTypes";

export class TerminalSessionController {
  constructor(private readonly deps: TerminalControllerDeps) {}

  async preflight(actor: SessionPrincipal, input: PreflightInput) {
    const scope = input;
    await this.requireOperator(actor, scope);
    await this.cleanupFiles();
    const planning = await this.requireApproved(scope.taskId);
    const repository = await this.repositoryOf(scope.projectId);
    const found = await this.deps.guard.readCheckout({ userId: actor.userId, projectId: scope.projectId, repository });
    const checkout = found && { path: found.path, branch: found.branch, detachedSha: found.detachedSha, dirty: found.dirty };
    const worktree = await this.deps.folders.preview({ taskId: scope.taskId, issueNumber: planning.issue.number, repository, checkout: found });
    const issueImages = await this.deps.issueImages.select(scope.taskId, planning.issue.body);
    const sessionService = { running: await this.deps.guard.serviceRunning() };
    const defaultPrompt = buildDefaultPrompt(promptSource(planning));
    const view = await this.deps.purposes.preview(scope.taskId, input.purpose, { projectId: scope.projectId, userId: actor.userId });
    return { checkout, worktree, defaultPrompt, maxPromptLength: MAX_PROMPT_LENGTH, issueImages, sessionService, prompt: view.prompt ?? defaultPrompt, choice: view.choice, agents: view.agents };
  }

  async open(actor: SessionPrincipal, input: OpenInput) {
    this.deps.guard.assertEnabled();
    await this.requireOperator(actor, input);
    await this.cleanupFiles();
    const planning = await this.requireApproved(input.taskId);
    const existing = await this.deps.sessions.findByRequestKey(actor.userId, input.requestKey);
    if (existing && !existing.launchFailedAt) return openedResult(existing);
    const resolved = await this.deps.purposes.resolve(input.taskId, input.purpose);
    if (!input.allowAdditional && await this.deps.sessions.hasActiveSession(input.taskId, actor.userId, resolved.itemStart?.replacesSessionId)) throw new TaskError("session_already_active");
    await this.deps.guard.assertServiceRunning();
    this.deps.guard.assertPrompt(input.prompt);
    const repository = await this.repositoryOf(input.projectId);
    const checkout = await this.deps.guard.requireCheckout({ userId: actor.userId, projectId: input.projectId, repository });
    await this.deps.guard.assertTools({ agent: resolved.columns.agent ?? "claude", model: resolved.columns.model ?? DEFAULT_SESSION_CHOICE.model, effort: resolved.columns.effort ?? DEFAULT_SESSION_CHOICE.effort }, input.taskId);
    await this.deps.guard.assertSkills();
    const plan = await this.deps.delivery.plan({ userId: actor.userId, taskId: input.taskId, issueBody: planning.issue.body, attachmentIds: input.attachmentIds, issueImageIds: input.issueImageIds });
    return this.deps.machineClaims.during({ taskId: input.taskId, hostId: this.deps.hostId, actorId: actor.userId }, async () => {
      const folder = await this.deps.folders.resolve({ taskId: input.taskId, issueNumber: planning.issue.number, repository, checkout, acceptHeadBase: input.acceptHeadBase });
      return this.start({ actor, input, planning, checkout: folder, plan, resolved });
    });
  }

  private async start({ actor, input, planning, checkout, plan, resolved }: OpenRequest) {
    return this.deps.launcher.startManual({ actor, input, planning, checkout, plan, resolved });
  }

  private async cleanupFiles() {
    await this.deps.cleanup.cleanup(new Date()).catch(() => undefined);
  }

  private requireOperator(actor: SessionPrincipal, scope: Scope) {
    return this.deps.authorization.requireOperate({ projectId: scope.projectId, taskId: scope.taskId, actorId: actor.userId }, { action: "session.open" });
  }

  private async requireApproved(taskId: string) {
    const planning = await this.deps.sessions.approvedPlanning(taskId);
    if (!planning) throw new TaskError("planning_not_approved");
    return planning;
  }

  private async repositoryOf(projectId: string) {
    const project = await this.deps.projects.findById(projectId);
    if (!project) throw new TaskError("project_unavailable");
    return repositoryOf(project);
  }
}
