import { ComprehensionError } from "../../comprehension/comprehensionErrors";
import type { ComprehensionSource, SourceLocation } from "../../comprehension/comprehensionSource";
import type { WorkDocumentDao } from "../../database/dao/workDocumentDao";
import type { SessionPrincipal } from "../../../context";
import { parseWorkDocumentRef, WORK_DOCUMENT_SOURCE } from "../../../schemas/workDocument";
import type { RepositoryAccessService } from "../projects/repositoryAccessService";
import { TaskError } from "../tasks/taskErrors";
import type { WorkDocumentReader } from "./workDocumentReader";

export type WorkReadAccess = Pick<RepositoryAccessService, "requireRead">;
type Dependencies = { works: Pick<WorkDocumentDao, "taskInProject">; reader: WorkDocumentReader; repositories: () => WorkReadAccess };

export class WorkDocumentSource implements ComprehensionSource {
  readonly type = WORK_DOCUMENT_SOURCE;

  constructor(private readonly deps: Dependencies) {}

  async resolve(actor: SessionPrincipal, input: SourceLocation) {
    const document = await this.readableDocument(actor, input);
    const bundle = await this.deps.reader.read(document);
    if (!bundle) throw new ComprehensionError("document_unavailable");
    return bundle;
  }

  async authorize(actor: SessionPrincipal, input: SourceLocation) {
    await this.readableDocument(actor, input);
  }

  private async readableDocument(actor: SessionPrincipal, { projectId, ref }: SourceLocation) {
    await this.deps.repositories().requireRead(actor, projectId);
    const document = parseWorkDocumentRef(ref);
    if (!document) throw new ComprehensionError("document_unavailable");
    if (!await this.deps.works.taskInProject({ projectId, taskId: document.taskId })) throw new TaskError("task_unavailable");
    return document;
  }
}
