export type OpenPullRequest = { number: number; title: string; headBranch: string };

export interface PullRequestGateway {
  listOpen(input: { token: string; owner: string; name: string; baseBranch: string }): Promise<OpenPullRequest[]>;
}
