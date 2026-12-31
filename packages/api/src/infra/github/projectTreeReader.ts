import type { RepositoryIdentity } from "../../application/database/dao/projectDao";
import { githubApiBase, githubAuthorization } from "./githubRequest";
import { boundedText, repoPath } from "./scopedContextHelpers";

const EMPTY_REPOSITORY_STATUS = 409;
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_COMMIT_BYTES = 2 * 1024 * 1024;
const MAX_TREE_BYTES = 24 * 1024 * 1024;
const COMMIT_SHA = /^[a-f\d]{40}$/iu;
const FILE_TYPE = "blob";

export type ProjectTree = { commitSha: string; paths: string[]; truncated: boolean };
export type ProjectTreeInput = { token: string; repository: RepositoryIdentity; defaultBranch: string };

export class GitHubProjectTreeReader {
  constructor(private readonly fetcher: typeof fetch = fetch) {}

  async read(input: ProjectTreeInput): Promise<ProjectTree | null> {
    const base = `/repos/${repoPath(input.repository)}`;
    const commit = await this.get(input.token, `${base}/commits/${encodeURIComponent(input.defaultBranch)}`, MAX_COMMIT_BYTES);
    if (!commit) return null;
    if (typeof commit.sha !== "string" || !COMMIT_SHA.test(commit.sha)) throw new Error("invalid_commit");
    const tree = await this.get(input.token, `${base}/git/trees/${commit.sha}?recursive=1`, MAX_TREE_BYTES);
    if (!tree || !Array.isArray(tree.tree)) throw new Error("invalid_tree");
    const paths = (tree.tree as { type?: unknown; path?: unknown }[]).flatMap((entry) => entry.type === FILE_TYPE && typeof entry.path === "string" ? [entry.path] : []);
    return { commitSha: commit.sha, paths, truncated: tree.truncated === true };
  }

  private async get(token: string, path: string, limit: number): Promise<Record<string, unknown> | null> {
    const headers = { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", ...githubAuthorization(token) };
    const response = await this.fetcher(githubApiBase() + path, { headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), redirect: "error" });
    if (response.status === EMPTY_REPOSITORY_STATUS) return null;
    if (!response.ok) throw new Error("github_unavailable");
    return JSON.parse(await boundedText(response, limit)) as Record<string, unknown>;
  }
}
