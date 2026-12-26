import type { AutomationDao } from "../../database/dao/automationDao";
import { TaskError } from "../tasks/taskErrors";

export class ManualStartGuard {
  constructor(private readonly automations: Pick<AutomationDao, "findActive">) {}
  async requireManual(taskId: string) {
    if ((await this.automations.findActive(taskId))?.state === "running") throw new TaskError("automation_running");
  }
}
