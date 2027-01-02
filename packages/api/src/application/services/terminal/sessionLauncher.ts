import type { ApprovedPlanning, CreateTerminalSessionInput, CreatedTerminalSession, TerminalSessionRecord } from "../../database/dao/terminalSessionDao";
import type { ProjectRecord } from "../../database/dao/projectDao";
import type { SessionPrincipal } from "../../../context";
import type { SessionAttachmentDelivery, AttachmentPlan } from "./sessionAttachmentDelivery";
import { EMPTY_PLAN } from "./sessionAttachmentDelivery";
import { SessionPrepareStep, openedResult, type SessionRequest } from "./terminalOpenSteps";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { SessionContextBuilder } from "../../terminal/sessionContext";
import type { TerminalLog } from "./terminalLaunchLog";
import type { VerifiedCheckout } from "../projects/localCheckoutService";
import type { TerminalOpenGuard } from "./terminalOpenGuard";
import { repositoryOf } from "../projects/localCheckoutService";
import { TaskError } from "../tasks/taskErrors";
import type { ResolvedPurpose } from "../../terminal/sessionPurposeInput";
import type { PermissionMode } from "../../terminal/sessionInteraction";
import type { SessionFolderService } from "../worktrees/sessionFolderService";
import type { ReviewerChoiceRecord } from "../../database/dao/executionReviewDao";
import type { SessionMapContext } from "../map-context/sessionMapContext";

import { launchSessionInput, launchedPurpose } from "./launchSessionInput";
import type { LaunchInput } from "./launchSessionInput";

export type { ExecutionReviewLaunchInput, LaunchInput, PublishLaunchInput, ReviewPurpose } from "./launchSessionInput";
type LaunchDeps = { sessions: TerminalSessionDao; projects: { findById(projectId: string): Promise<ProjectRecord | null> }; guard: Pick<TerminalOpenGuard, "assertServiceRunning" | "assertPrompt" | "requireCheckout" | "assertTools" | "assertSkills">; delivery: SessionAttachmentDelivery; mapContext: SessionMapContext; context: SessionContextBuilder; log: TerminalLog; hostId: string; purposes: { confirm(input: { resolved: ResolvedPurpose; actorId: string; sessionId: string }): Promise<void> }; folders: Pick<SessionFolderService, "resolve">; resolveAccount?: (input: { taskId: string; agent: "claude" | "codex"; actorId: string; model?: string | null }) => Promise<string | null> };
type ManualLaunch = { actor: SessionPrincipal; input: { taskId: string; projectId: string; requestKey: string; prompt: string; permissionMode: PermissionMode }; planning: ApprovedPlanning; checkout: VerifiedCheckout; plan: AttachmentPlan; resolved: ResolvedPurpose };
type ManualSessionInput = Pick<ManualLaunch, "actor" | "input" | "planning" | "checkout"> & { choice: ResolvedPurpose["columns"]; reviewer?: ReviewerChoiceRecord };
const DIRECT_ROUTE = "direct_execution";
const ROUTE_PURPOSE = "route";

export class SessionLauncher {
  private readonly prepareStep: SessionPrepareStep;
  constructor(private readonly deps: LaunchDeps) {
    this.prepareStep = new SessionPrepareStep(deps);
  }

  async launch(input: LaunchInput): Promise<CreatedTerminalSession> {
    const existing = await this.deps.sessions.findByRequestKey(input.actorId, input.requestKey);
    if (existing && !existing.launchFailedAt) return { session: existing, created: false };
    const { planning, checkout } = await this.preconditions(input);
    const agentAccountId = await this.resolveAccount({ taskId: input.taskId, agent: input.choice.agent, actorId: input.actorId, model: input.choice.model });
    const created = await this.create(launchSessionInput(input, { planning, checkout, hostId: this.deps.hostId, agentAccountId }), EMPTY_PLAN);
    if (!created.created) return created;
    const resolved = launchedPurpose(input);
    if (resolved) await this.deps.purposes.confirm({ resolved, actorId: input.actorId, sessionId: created.session.id });
    const request = { prompt: input.prompt, dataFile: "dataFile" in input ? input.dataFile : undefined };
    await this.prepare({ session: created.session, request, plan: EMPTY_PLAN, route: planning.route, taskId: input.taskId });
    return created;
  }

  async startManual({ actor, input, planning, checkout, plan, resolved }: ManualLaunch) {
    const agentAccountId = await this.resolveAccount({ taskId: input.taskId, agent: resolved.columns.agent ?? "claude", actorId: actor.userId, model: resolved.columns.model });
    const created = await this.create(this.manualSessionInput({ actor, input, planning, checkout, choice: resolved.columns, reviewer: resolved.reviewer }, agentAccountId), plan);
    if (!created.created) return openedResult(created.session);
    await this.deps.purposes.confirm({ resolved, actorId: actor.userId, sessionId: created.session.id });
    await this.prepareStep.run(created.session, { prompt: input.prompt }, plan);
    this.deps.log.opened({ sessionId: created.session.id, taskId: input.taskId, route: planning.route });
    return openedResult(created.session, plan.unavailableIssueImages);
  }

  private async preconditions(input: LaunchInput) {
    await this.deps.guard.assertServiceRunning();
    this.deps.guard.assertPrompt(input.prompt);
    const project = await this.deps.projects.findById(input.projectId);
    if (!project) throw new TaskError("project_unavailable");
    const repository = repositoryOf(project);
    const checkout = await this.deps.guard.requireCheckout({ userId: input.actorId, projectId: input.projectId, repository });
    await this.deps.guard.assertTools(input.choice, input.taskId);
    await this.deps.guard.assertSkills();
    const planning = await this.deps.sessions.approvedPlanning(input.taskId);
    if (!planning) throw new TaskError("planning_not_approved");
    return { planning, checkout: await this.deps.folders.resolve({ taskId: input.taskId, issueNumber: planning.issue.number, repository, checkout, acceptHeadBase: false }) };
  }

  private async create(input: CreateTerminalSessionInput, plan: AttachmentPlan) {
    return this.deps.sessions.create(input, this.deps.delivery.links(plan));
  }

  private manualSessionInput({ actor, input, planning, checkout, choice, reviewer }: ManualSessionInput, agentAccountId: string | null): CreateTerminalSessionInput {
    const executionReviewer = choice.purpose === ROUTE_PURPOSE && planning.route === DIRECT_ROUTE && reviewer ? { executionReviewer: reviewer } : {};
    return { taskId: input.taskId, projectId: input.projectId, userId: actor.userId, planningDecisionId: planning.decisionId, route: planning.route, requestKey: input.requestKey, checkoutPath: checkout.path, branch: checkout.branch, dirty: checkout.dirty, runtime: "flow_dev", permissionMode: input.permissionMode, hostId: this.deps.hostId, ...choice, agentAccountId, ...executionReviewer };
  }

  private resolveAccount(input: { taskId: string; agent: "claude" | "codex"; actorId: string; model?: string | null }) {
    return this.deps.resolveAccount?.(input) ?? Promise.resolve(null);
  }

  private async prepare({ session, request, plan, route, taskId }: { session: TerminalSessionRecord; request: SessionRequest; plan: AttachmentPlan; route: ApprovedPlanning["route"]; taskId: string }) {
    await this.prepareStep.run(session, request, plan);
    this.deps.log.opened({ sessionId: session.id, taskId, route });
  }
}
