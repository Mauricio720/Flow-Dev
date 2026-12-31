import type { SessionPrincipal } from "../../../context";
import type { TaskDao, TaskRecord } from "../../database/dao/taskDao";
import type { TaskPublicationDao, UnresolvedPublication } from "../../database/dao/taskPublicationDao";
import type { PublishedIssueFinder } from "../../github/publishedIssueFinder";
import type { RepositoryAccessService } from "../projects/repositoryAccessService";
import { parseIssueDraft } from "./draftRules";
import type { ReadyAssignmentService } from "./readyAssignmentService";
import { TaskError } from "./taskErrors";

const ABSENCE_CONFIRMATION_MS = 120_000;
const NOT_CREATED_REASON = "publication_not_created";

type Deps = { tasks: Pick<TaskDao, "findRevision">; publications: Pick<TaskPublicationDao, "settle">; repositories: Pick<RepositoryAccessService, "contextCredentials">; issues: PublishedIssueFinder; readyAssignment?: Pick<ReadyAssignmentService, "settle">; clock?: () => Date };

export class PublicationReconciler {
  constructor(private readonly deps: Deps) {}

  async resolve(actor: SessionPrincipal, task: TaskRecord, attempt: UnresolvedPublication) {
    const { repository, token, publisherGithubId } = await this.deps.repositories.contextCredentials(actor, task.projectId);
    if (repository.githubId !== attempt.repositoryId) throw new TaskError("destination_unavailable");
    if (publisherGithubId !== attempt.publisherGithubId) throw new TaskError("identity_mismatch");
    const receipt = await this.deps.issues.find({ ...attempt, owner: repository.owner, name: repository.name, token, body: attempt.bodyMarkdown });
    if (!receipt) return this.settleAbsence(attempt);
    await this.deps.publications.settle(task.id, attempt.attemptId, { status: "created", receipt });
    const priorityPoints = await this.priorityPoints(attempt);
    await this.deps.readyAssignment?.settle({ claim: { ...attempt, projectId: task.projectId }, token, receipt, priorityPoints });
  }

  private async settleAbsence(attempt: UnresolvedPublication) {
    const now = this.deps.clock?.() ?? new Date();
    if (now.getTime() - attempt.dispatchedAt.getTime() < ABSENCE_CONFIRMATION_MS) return;
    await this.deps.publications.settle(attempt.taskId, attempt.attemptId, { status: "rejected", reason: NOT_CREATED_REASON });
  }

  private async priorityPoints(attempt: UnresolvedPublication) {
    const revision = await this.deps.tasks.findRevision(attempt.taskId, attempt.revisionId);
    return revision ? parseIssueDraft(revision.canonicalDraft).priorityPoints : null;
  }
}
