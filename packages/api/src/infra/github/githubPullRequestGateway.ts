import type { OpenPullRequest, PullRequestGateway } from "../../application/github/pullRequestGateway";
import { GITHUB_TIMEOUT_MS, githubApiBase, githubRequest } from "./githubRequest";

const ACCEPT = "application/vnd.github+json";
type PullRequestResponse = { number: number; title: string; head: { ref: string } }[];

export class GitHubPullRequestGateway implements PullRequestGateway {
  constructor(private readonly fetcher: typeof fetch = fetch, private readonly baseUrl = githubApiBase(), private readonly timeoutMs = GITHUB_TIMEOUT_MS) {}

  async listOpen(input: { token: string; owner: string; name: string; baseBranch: string }): Promise<OpenPullRequest[]> {
    const owner = encodeURIComponent(input.owner);
    const name = encodeURIComponent(input.name);
    const base = encodeURIComponent(input.baseBranch);
    const path = `/repos/${owner}/${name}/pulls?state=open&base=${base}&sort=updated&per_page=20`;
    const response = await githubRequest<PullRequestResponse>(this.fetcher, { url: this.baseUrl + path, init: { headers: { accept: ACCEPT, authorization: `Bearer ${input.token}` } } }, this.timeoutMs);
    return response.body.map(toPullRequest);
  }
}

function toPullRequest(row: PullRequestResponse[number]): OpenPullRequest {
  if (!Number.isInteger(row.number) || typeof row.title !== "string" || typeof row.head?.ref !== "string") throw new Error("Invalid GitHub pull request response");
  return { number: row.number, title: row.title, headBranch: row.head.ref };
}
