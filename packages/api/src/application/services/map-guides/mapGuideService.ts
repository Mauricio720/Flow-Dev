import type { SessionPrincipal } from "../../../context";
import type { MapGuide, MapGuideDao } from "../../database/dao/mapGuideDao";
import { TaskError } from "../tasks/taskErrors";
import { mapGuideOptions } from "./mapGuideCatalog";
import type { ProjectGuideSource } from "../skill-human/projectGuideSource";

export class MapGuideService {
  constructor(private readonly guides: MapGuideDao, private readonly source: Pick<ProjectGuideSource, "catalogOf">) {}

  byEntity(projectId: string, entityId: string): Promise<MapGuide[] | null> {
    return this.guides.byEntity(projectId, entityId);
  }

  options(actor: SessionPrincipal, projectId: string) {
    return mapGuideOptions(this.source, actor, projectId);
  }

  async add(input: { actor: SessionPrincipal; projectId: string; entityId: string; kind: string; path: string }) {
    const catalog = await this.options(input.actor, input.projectId);
    if (catalog.kind !== "ready") throw new TaskError("map_guide_invalid");
    const guide = catalog.items.find((item) => item.kind === input.kind && [item.path, ...item.otherPaths].includes(input.path));
    if (!guide) throw new TaskError("map_guide_invalid");
    return this.guides.add({ projectId: input.projectId, entityId: input.entityId, actorUserId: input.actor.userId, guide });
  }

  remove(projectId: string, guideId: string) {
    return this.guides.remove(projectId, guideId);
  }
}
