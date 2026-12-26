import type { ProjectRecord } from "../../database/dao/projectDao";
import type { SessionAgent } from "../../terminal/sessionAgentCatalog";
import type { BranchOriginReader } from "../../worktrees/branchOrigin";
import { repositoryOf } from "../projects/localCheckoutService";
import { publicationBranch } from "../publication/publicationDefaults";
import { requireValidBase } from "../publication/publicationStartChecks";
import type { StageTask } from "../publication/publicationStageLoader";
import { requireValidChoice } from "../review/reviewStartChecks";
import { TaskError } from "../tasks/taskErrors";
import { taskErrorMessage } from "../tasks/taskErrorMessage";
import type { SessionCatalogStatus } from "../terminal/sessionServiceStatus";
import type { TerminalOpenGuard } from "../terminal/terminalOpenGuard";
import { automationChoiceEntries, type AutomationChoiceEntry } from "./automationChoiceEntries";
import type { AutomationConfig, AutomationStage } from "./automationTypes";

export type ConfigCheckInput = { projectId: string; taskId: string; actorId: string; config: AutomationConfig; locked: AutomationStage[] };
export type AutomationConfigCheckDeps = { guard: Pick<TerminalOpenGuard, "assertTools" | "requireCheckout">; agents: ReadonlySet<SessionAgent>; catalog: Pick<SessionCatalogStatus, "codexStatus">; origins: Pick<BranchOriginReader, "isValidBranchName">; tasks: { taskContext(input: { taskId: string; projectId: string }): Promise<StageTask | null> }; projects: { findById(projectId: string): Promise<ProjectRecord | null> } };

export class AutomationConfigChecks {
  constructor(private readonly deps: AutomationConfigCheckDeps) {}

  async validate(input: ConfigCheckInput) {
    await this.choices(input);
    if (!input.locked.includes("publication")) await this.base(input);
  }

  private async choices({ taskId, config, locked }: ConfigCheckInput) {
    const codex = await this.deps.catalog.codexStatus(taskId);
    for (const entry of automationChoiceEntries(config, locked)) {
      try {
        requireValidChoice(entry.choice, this.deps.agents, codex);
        await this.deps.guard.assertTools(entry.choice, taskId);
      } catch (error) {
        throw fieldError(error, entry);
      }
    }
  }

  private async base(input: ConfigCheckInput) {
    const project = await this.deps.projects.findById(input.projectId);
    if (!project) throw new TaskError("project_unavailable");
    await this.deps.guard.requireCheckout({ userId: input.actorId, projectId: input.projectId, repository: repositoryOf(project) });
    const task = await this.deps.tasks.taskContext(input);
    if (!task?.issueNumber) throw new TaskError("task_unavailable");
    try {
      await requireValidBase({ baseBranch: input.config.publication.baseBranch, branch: publicationBranch(task.issueNumber), checkoutRoot: task.checkoutRoot, origins: this.deps.origins });
    } catch (error) {
      throw error instanceof TaskError && error.reason === "publication_base_invalid" ? new TaskError(error.reason, { ...error.fieldErrors, field: "publication.baseBranch" }, error) : error;
    }
  }
}

function fieldError(error: unknown, { field, type }: AutomationChoiceEntry) {
  if (!(error instanceof TaskError)) return error;
  const message = error.fieldErrors?.message ?? taskErrorMessage(error.reason, error.fieldErrors);
  return new TaskError(error.reason, { ...error.fieldErrors, field, ...(type ? { type, message: `${message} (${type})` } : { message }) }, error);
}
