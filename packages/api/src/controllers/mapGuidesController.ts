import type { MapGuideService } from "../application/services/map-guides/mapGuideService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { SessionPrincipal } from "../context";
import { TaskError } from "../application/services/tasks/taskErrors";

export class MapGuidesController {
  constructor(private readonly guides: MapGuideService, private readonly repositories: RepositoryAccessService) {}

  async byEntity(actor: SessionPrincipal, input: { projectId: string; entityId: string }) {
    const repository = await this.repositories.requireRead(actor, input.projectId);
    const items = await this.guides.byEntity(input.projectId, input.entityId);
    if (!items) throw new TaskError("task_unavailable");
    return { items, canEdit: !repository.archived };
  }

  async options(actor: SessionPrincipal, input: { projectId: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.guides.options(actor, input.projectId);
  }

  async add(actor: SessionPrincipal, input: { projectId: string; entityId: string; kind: string; path: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.guides.add({ ...input, actor });
  }

  async remove(actor: SessionPrincipal, input: { projectId: string; guideId: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.guides.remove(input.projectId, input.guideId);
  }
}
