import type { PullRequestGateway, OpenPullRequest } from "../../github/pullRequestGateway";
import type { PullRequestComparison, PullRequestMerge } from "../../worktrees/pullRequestMerge";
import type { RepositoryAuthorizationService } from "../../github/repositoryAuthorizationService";
import type { ConflictingPullRequest } from "../../database/dao/baseIntegrationDao";

const CHECK_DEADLINE_MS = 10_000;
const RESULT_MARGIN_MS = 500;

export type PullRequestConflictsInput = { actorId: string; checkoutRoot: string; path: string; repository: { owner: string; name: string }; baseBranch: string; workBranch: string };

export type PullRequestConflictsDeps = { auth: Pick<RepositoryAuthorizationService, "accessToken">; gateway: PullRequestGateway; merge: PullRequestMerge; now?: () => number };

export class PullRequestConflicts {
  private readonly now: () => number;

  constructor(private readonly deps: PullRequestConflictsDeps) {
    this.now = deps.now ?? Date.now;
  }

  async read(input: PullRequestConflictsInput): Promise<ConflictingPullRequest[] | null> {
    try {
      return await deadline(this.load(input, this.now() + CHECK_DEADLINE_MS - RESULT_MARGIN_MS));
    } catch {
      return null;
    }
  }

  private async load(input: PullRequestConflictsInput, workDeadline: number) {
    const token = await this.deps.auth.accessToken(input.actorId);
    if (!token) return null;
    const listed = await this.deps.gateway.listOpen({ token, owner: input.repository.owner, name: input.repository.name, baseBranch: input.baseBranch });
    if (this.now() >= workDeadline) return null;
    const others = listed.filter((pullRequest) => pullRequest.headBranch !== input.workBranch);
    const repository = `${input.repository.owner}/${input.repository.name}`;
    const comparison = await this.deps.merge.conflictingFiles({ checkoutRoot: input.checkoutRoot, path: input.path, repository, baseBranch: input.baseBranch, numbers: others.map((pullRequest) => pullRequest.number), deadline: workDeadline });
    return conflictingAmong(others, comparison);
  }
}

function conflictingAmong(pullRequests: OpenPullRequest[], { compared, complete }: PullRequestComparison) {
  const filesByNumber = new Map(compared.map((entry) => [entry.number, entry.files]));
  const matches = pullRequests.flatMap(({ number, title }) => {
    const files = filesByNumber.get(number);
    return files?.length ? [{ number, title, files }] : [];
  });
  return matches.length || complete ? matches : null;
}

async function deadline<T>(work: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), CHECK_DEADLINE_MS); });
  try { return await Promise.race([work, timeout]); }
  finally { clearTimeout(timer!); }
}
