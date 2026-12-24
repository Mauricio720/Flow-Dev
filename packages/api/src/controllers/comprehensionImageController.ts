import { ComprehensionError } from "../application/comprehension/comprehensionErrors";
import type { ComprehensionDao } from "../application/database/dao/comprehensionDao";
import type { ComprehensionImageDao } from "../application/database/dao/comprehensionImageDao";
import { ProjectUnavailableError, type ProjectAccessService } from "../application/services/access/projectAccessService";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { SessionPrincipal } from "../context";

export type ComprehensionImageDeps = {
  images: Pick<ComprehensionImageDao, "find" | "readContent">;
  openings: Pick<ComprehensionDao, "findOpening">;
  projects: Pick<ProjectAccessService, "requireProject">;
};

export class ComprehensionImageController {
  constructor(private readonly deps: ComprehensionImageDeps) {}

  async read(actor: SessionPrincipal, imageId: string) {
    if (!actor.sessionId) throw new TaskError("session_required");
    const found = await this.deps.images.find(imageId);
    if (!found) throw new ComprehensionError("experience_forbidden");
    await this.requireAccess(actor, found);
    const image = await this.deps.images.readContent(imageId);
    if (!image) throw new ComprehensionError("experience_forbidden");
    return { contentType: image.contentType, content: image.bytes };
  }

  private async requireAccess(actor: SessionPrincipal, image: { projectId: string; experienceId: string }) {
    try {
      await this.deps.projects.requireProject(actor, image.projectId);
    } catch (error) {
      if (error instanceof ProjectUnavailableError) throw new ComprehensionError("experience_forbidden");
      throw error;
    }
    if (!(await this.deps.openings.findOpening(actor.userId, image.experienceId))) throw new ComprehensionError("experience_forbidden");
  }
}
