import type { BaseIntegrationDao } from "../../database/dao/baseIntegrationDao";
import type { BaseIntegrator } from "../../worktrees/baseIntegrator";
import type { WorkBaseTaskReader } from "./workBaseTarget";

export type BaseBackupCleanupDeps = { tasks: WorkBaseTaskReader; integrations: Pick<BaseIntegrationDao, "idsForTask" | "openForTask">; integrator: Pick<BaseIntegrator, "discard">; report: (error: unknown) => void };

export class BaseBackupCleanup {
  constructor(private readonly deps: BaseBackupCleanupDeps) {}

  async forWork(input: { taskId: string; projectId: string }) {
    try {
      const task = await this.deps.tasks(input);
      if (task?.checkoutRoot) await this.discard(input.taskId, task.checkoutRoot);
    } catch (error) {
      this.deps.report(error);
    }
  }

  async forFolder(input: { taskId: string; checkoutRoot: string }) {
    try {
      await this.discard(input.taskId, input.checkoutRoot);
    } catch (error) {
      this.deps.report(error);
    }
  }

  private async discard(taskId: string, checkoutRoot: string) {
    const [ids, open] = await Promise.all([this.deps.integrations.idsForTask(taskId), this.deps.integrations.openForTask(taskId)]);
    await this.deps.integrator.discard({ checkoutRoot, ids: ids.filter((id) => id !== open?.id) });
  }
}
