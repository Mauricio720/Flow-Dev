import type { ExecutionPlanDao } from "../../database/dao/executionPlanDao";
import type { TaskSetReadDao } from "../../database/dao/taskSetReadDao";
import { DEFAULT_SESSION_CHOICE, agentAvailability, choiceProblem, modelUnavailableMessage, publishedAgentAvailability } from "../../terminal/sessionAgentCatalog";
import type { SessionAgent } from "../../terminal/sessionAgentCatalog";
import { ROUTE_PURPOSE } from "../../terminal/sessionPurposeInput";
import type { OpenPurpose, PreviewPurpose, PurposePreview, ResolvedPurpose } from "../../terminal/sessionPurposeInput";
import { TaskError } from "../tasks/taskErrors";
import type { PlanLog } from "../tasks-set/planLog";
import type { TaskSetLoader } from "../tasks-set/taskSetLoader";
import { executionPromptOf, loadItem, requireStartable } from "./purposePlanItem";
import { planItemStart, requireChoiceAllowed } from "./purposePlanItemStart";
import type { SessionControlDao } from "../../terminal/sessionInteractionPorts";
import { findSpec } from "./purposeSpecs";
import { resolveReviewerChoice } from "./reviewerChoiceCheck";
import { buildGenerationPrompt } from "./taskPlanPrompts";
import type { SessionCatalogStatus } from "./sessionServiceStatus";
import { rememberedChoice, type SessionViewer } from "./rememberedChoice";
import type { RecentSessionChoiceDao } from "../../database/dao/recentSessionChoiceDao";

export type PurposeDeps = {
  specs: Pick<TaskSetReadDao, "specs">;
  loader: Pick<TaskSetLoader, "load">;
  plans: Pick<ExecutionPlanDao, "find" | "markForced" | "updateChoice">;
  controls?: Pick<SessionControlDao, "requestEnd">;
  agents: ReadonlySet<SessionAgent>;
  catalog?: SessionCatalogStatus;
  recentChoices?: RecentSessionChoiceDao;
  log: PlanLog;
  now: () => Date;
};

export class SessionPurposeResolver {
  constructor(private readonly deps: PurposeDeps) {}

  async preview(taskId: string, purpose: PreviewPurpose, viewer?: SessionViewer): Promise<PurposePreview> {
    const agents = await this.availability(taskId);
    if (purpose.kind === "route") return { prompt: null, choice: purpose.choice ?? await rememberedChoice(this.deps, { taskId, purpose: "route", viewer }), agents };
    if (purpose.kind === "generate_tasks") {
      const spec = await findSpec(this.deps.specs, { taskId, specArtifactId: purpose.specArtifactId });
      return { prompt: buildGenerationPrompt(spec.path), choice: await rememberedChoice(this.deps, { taskId, purpose: "generate_tasks", viewer }), agents };
    }
    const loaded = await loadItem(this.deps, { taskId, planItemId: purpose.planItemId });
    requireStartable(loaded);
    return { prompt: executionPromptOf(loaded), choice: loaded.item.choice, agents };
  }

  async resolve(taskId: string, purpose: OpenPurpose = ROUTE_PURPOSE): Promise<ResolvedPurpose> {
    if (purpose.kind === "route") {
      const choice = purpose.choice ?? DEFAULT_SESSION_CHOICE;
      if (purpose.choice) await this.validateChoice(taskId, choice);
      const validation = this.deps.catalog ? { agents: this.deps.agents, catalog: this.deps.catalog } : undefined;
      const reviewer = await resolveReviewerChoice({ reviewer: purpose.reviewer, taskId, validation });
      return { columns: { purpose: "route", ...choice }, itemStart: null, reviewer };
    }
    if (purpose.kind === "publish") return { columns: { purpose: "publish", ...purpose.choice }, itemStart: null };
    if (purpose.kind === "generate_tasks") return this.generation(taskId, purpose);
    return this.planItem(taskId, purpose);
  }

  async confirm(input: { resolved: ResolvedPurpose; actorId: string; sessionId: string }) {
    const { itemStart, columns } = input.resolved;
    if (!itemStart) return;
    const at = this.deps.now();
    await this.deps.plans.markForced({ itemId: itemStart.itemId, by: itemStart.force ? input.actorId : null, at: itemStart.force ? at : null });
    if (itemStart.choice) await this.deps.plans.updateChoice({ itemId: itemStart.itemId, choice: itemStart.choice });
    if (itemStart.replacesSessionId) await this.deps.controls?.requestEnd(itemStart.replacesSessionId, at);
    this.deps.log.itemStarted({ item: itemStart.itemId, session: input.sessionId, agent: columns.agent ?? null, model: columns.model ?? null, effort: columns.effort ?? null, force: itemStart.force });
  }

  private async generation(taskId: string, purpose: Extract<OpenPurpose, { kind: "generate_tasks" }>): Promise<ResolvedPurpose> {
    await findSpec(this.deps.specs, { taskId, specArtifactId: purpose.specArtifactId });
    await this.validateChoice(taskId, purpose.choice);
    return { columns: { purpose: "generate_tasks", ...purpose.choice }, itemStart: null };
  }

  private async planItem(taskId: string, purpose: Extract<OpenPurpose, { kind: "plan_item" }>): Promise<ResolvedPurpose> {
    const loaded = await loadItem(this.deps, { taskId, planItemId: purpose.planItemId });
    requireStartable(loaded);
    requireChoiceAllowed(loaded, purpose.choice);
    const choice = purpose.choice ?? loaded.item.choice;
    await this.validateChoice(taskId, choice);
    return planItemStart(loaded, { choice, force: purpose.force === true });
  }

  private async availability(taskId: string) {
    if (!this.deps.catalog) return agentAvailability(this.deps.agents);
    const [running, status] = await Promise.all([this.deps.catalog.running(), this.deps.catalog.codexStatus(taskId)]);
    return publishedAgentAvailability(this.deps.agents, status, running);
  }

  private async validateChoice(taskId: string, choice: import("../../terminal/sessionAgentCatalog").AgentChoice) {
    const catalog = await this.deps.catalog?.codexStatus(taskId);
    if (choice.agent === "codex" && this.deps.catalog && !catalog) throw new TaskError("agent_unavailable", { message: "O catálogo do Codex ainda não foi publicado." });
    const problem = choiceProblem(choice, this.deps.agents, catalog);
    if (!problem) return;
    const message = problem === "model_unavailable" ? modelUnavailableMessage(choice.model) : choice.agent === "codex" ? catalog?.reason ?? undefined : undefined;
    throw new TaskError(problem, message ? { message } : undefined);
  }
}
