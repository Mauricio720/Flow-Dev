import type { MapEntityAcceptanceService } from "../application/services/map-links/mapEntityAcceptanceService";
import type { SessionPrincipal } from "../context";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { TaskDao } from "../application/database/dao/taskDao";
import { TaskError } from "../application/services/tasks/taskErrors";

export class MapEntityAcceptanceController {
  constructor(private readonly tasks: TaskDao, private readonly repositories: RepositoryAccessService, private readonly acceptance: MapEntityAcceptanceService) {}

  async accept(actor: SessionPrincipal, input: { projectId: string; taskId: string; requestKey: string; expectedVersion: number; baseRevisionId: string; proposalId: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    await this.repositories.authoring.requireAdmin(actor);
    const task = await this.tasks.findScoped(input.projectId, input.taskId);
    if (!task) throw new TaskError("task_unavailable");
    if (task.authorUserId !== actor.userId) throw new TaskError("author_required");
    return this.acceptance.accept({ ...input, actorUserId: actor.userId });
  }
}
