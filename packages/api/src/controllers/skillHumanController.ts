import type { SkillHumanCatalogService } from "../application/services/skill-human/skillHumanCatalogService";
import type { SessionPrincipal } from "../context";

export class SkillHumanController {
  constructor(private readonly service: SkillHumanCatalogService) {}

  catalog(actor: SessionPrincipal, projectId: string) {
    return this.service.catalog(actor, projectId);
  }
}
