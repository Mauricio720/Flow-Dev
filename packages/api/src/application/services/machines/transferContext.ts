import type { ProjectDao } from "../../database/dao/projectDao";
import type { WorkMachineDao, WorkMachineRecord } from "../../database/dao/workMachineDao";
import type { WorktreeChoiceDao } from "../../database/dao/worktreeChoiceDao";
import { repositoryOf } from "../projects/localCheckoutService";
import type { VerifiedCheckoutReader } from "../projects/verifiedCheckoutReader";
import { TaskError } from "../tasks/taskErrors";
import { requireOpenWork } from "../worktrees/worktreeRules";
import { machineName } from "./machineName";

export type TransferScope = { projectId: string; taskId: string; actorId: string; issueNumber: number };
export type TransferContextDeps = {
  choices: Pick<WorktreeChoiceDao, "state">;
  machines: Pick<WorkMachineDao, "find">;
  projects: Required<Pick<ProjectDao, "findById">>;
  checkouts: Pick<VerifiedCheckoutReader, "require" | "read">;
  hostId: string;
};

export class TransferContextReader {
  constructor(private readonly deps: TransferContextDeps) {}

  async openWork(taskId: string) {
    const state = await this.deps.choices.state(taskId);
    requireOpenWork(state);
    return state;
  }

  owner(taskId: string) {
    return this.deps.machines.find(taskId);
  }

  changedError(owner: WorkMachineRecord | null) {
    return new TaskError("machine_changed", owner ? { machine: machineName(owner.hostId, this.deps.hostId) } : undefined);
  }

  async requireCheckout(scope: TransferScope) {
    const request = await this.checkoutRequest(scope);
    return { repository: request.repository, checkout: await this.deps.checkouts.require(request) };
  }

  async readCheckout(scope: TransferScope) {
    const request = await this.checkoutRequest(scope);
    return { repository: request.repository, checkout: await this.deps.checkouts.read(request) };
  }

  private async checkoutRequest(scope: TransferScope) {
    const project = await this.deps.projects.findById(scope.projectId);
    if (!project) throw new TaskError("project_unavailable");
    return { userId: scope.actorId, projectId: scope.projectId, repository: repositoryOf(project) };
  }
}
