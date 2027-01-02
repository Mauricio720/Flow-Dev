import type { MapContextHistoryDao } from "../application/database/dao/mapContextHistoryDao";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { SessionPrincipal } from "../context";
import { TaskError } from "../application/services/tasks/taskErrors";

export class MapContextController {
  constructor(private readonly history: MapContextHistoryDao, private readonly repositories: RepositoryAccessService) {}

  async byTask(actor: SessionPrincipal, input: { projectId: string; taskId: string }) {
    await this.repositories.requireRead(actor, input.projectId);
    const versions = await this.history.byTask(input.projectId, input.taskId);
    if (versions === null) throw new TaskError("task_unavailable");
    return { versions };
  }

  async content(actor: SessionPrincipal, input: { projectId: string; taskId: string; number: number }) {
    await this.repositories.requireRead(actor, input.projectId);
    const content = await this.history.content(input.projectId, input.taskId, input.number);
    if (content === null) throw new TaskError("task_unavailable");
    return { content };
  }
}
