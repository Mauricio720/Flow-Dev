import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { ExecutionReviewReader } from "../application/services/execution-review/executionReviewReader";
import type { ExecutionReviewService } from "../application/services/execution-review/executionReviewService";
import type { SessionPrincipal } from "../context";

export type ExecutionReviewScope = { projectId: string; taskId: string };
export type ExecutionReviewDecisionInput = ExecutionReviewScope & { sessionId: string; requestKey: string };
export type ExecutionReviewGuideInput = ExecutionReviewDecisionInput & { guidance: string };
export type ExecutionReviewControllerDeps = { repositories: Pick<RepositoryAccessService, "requireRead">; reader: ExecutionReviewReader; service: Pick<ExecutionReviewService, "accept" | "guide"> };

export class ExecutionReviewController {
  constructor(private readonly deps: ExecutionReviewControllerDeps) {}

  async get(actor: SessionPrincipal, input: ExecutionReviewScope) {
    await this.deps.repositories.requireRead(actor, input.projectId);
    return this.deps.reader.forTask({ ...input, actorId: actor.userId });
  }

  async accept(actor: SessionPrincipal, input: ExecutionReviewDecisionInput) {
    const record = await this.deps.service.accept({ ...input, actorId: actor.userId });
    return { review: await this.deps.reader.view(record, { ...input, actorId: actor.userId }) };
  }

  async guide(actor: SessionPrincipal, input: ExecutionReviewGuideInput) {
    const record = await this.deps.service.guide({ ...input, actorId: actor.userId });
    return { review: await this.deps.reader.view(record, { ...input, actorId: actor.userId }) };
  }
}
