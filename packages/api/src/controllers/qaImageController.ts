import type { QaImageReader } from "../application/database/dao/qaImageDao";
import { ProjectUnavailableError } from "../application/services/access/projectAccessService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { TaskError } from "../application/services/tasks/taskErrors";
import type { SessionPrincipal } from "../context";

export class QaImageController {
  constructor(private readonly images: QaImageReader, private readonly repositories: Pick<RepositoryAccessService, "requireRead">) {}

  async read(actor: SessionPrincipal, imageId: string) {
    if (!actor.sessionId) throw new TaskError("session_required");
    const projectId = await this.images.projectId(imageId);
    if (!projectId) throw new TaskError("image_unavailable");
    try {
      await this.repositories.requireRead(actor, projectId);
    } catch (error) {
      if (error instanceof ProjectUnavailableError || (error instanceof TaskError && ["access_revoked", "project_unavailable"].includes(error.reason))) throw new TaskError("image_unavailable", undefined, error);
      throw error;
    }
    const image = await this.images.readContent(imageId);
    if (!image || image.projectId !== projectId) throw new TaskError("image_unavailable");
    return { contentType: image.contentType, content: image.content };
  }
}
