import type { PublishedIssueFinder, PublishedIssueSearch } from "../../application/github/publishedIssueFinder";
import { RepositoryUnavailableError } from "../../application/github/repositoryErrors";
import { issueReceipt } from "./githubIssueReceipt";
import { githubApiBase, githubRequest } from "./githubRequest";

const GITHUB_API_VERSION = "2026-03-10";
const PAGE_SIZE = 100;
const MAX_PAGES = 10;
const CLOCK_SKEW_MS = 60_000;

type IssueItem = Record<string, unknown> & { title?: unknown; body?: unknown; created_at?: unknown; pull_request?: unknown; user?: { id?: unknown } | null };

export class GitHubPublishedIssueFinder implements PublishedIssueFinder {
  constructor(private readonly fetcher: typeof fetch = fetch) {}

  async find(input: PublishedIssueSearch) {
    const since = new Date(input.dispatchedAt.getTime() - CLOCK_SKEW_MS);
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const items = await this.page(input, since, page);
      const match = items.find((item) => isPublishedIssue(item, input, since));
      if (match) return issueReceipt(match, { ...input, labels: [] });
      if (items.length < PAGE_SIZE) return null;
    }
    throw new RepositoryUnavailableError();
  }

  private async page(input: PublishedIssueSearch, since: Date, page: number) {
    const query = new URLSearchParams({ state: "all", since: since.toISOString(), sort: "created", direction: "desc", per_page: String(PAGE_SIZE), page: String(page) });
    const url = `${githubApiBase()}/repos/${encodeURIComponent(input.owner)}/${encodeURIComponent(input.name)}/issues?${query}`;
    const headers = { accept: "application/vnd.github+json", authorization: `Bearer ${input.token}`, "x-github-api-version": GITHUB_API_VERSION };
    const { body } = await githubRequest<unknown>(this.fetcher, { url, init: { headers, redirect: "error" } });
    if (!Array.isArray(body)) throw new RepositoryUnavailableError();
    return body as IssueItem[];
  }
}

function isPublishedIssue(item: IssueItem, input: PublishedIssueSearch, since: Date) {
  if (item.pull_request || String(item.user?.id) !== input.publisherGithubId) return false;
  if (Date.parse(String(item.created_at)) < since.getTime()) return false;
  return item.title === input.title.trim() || normalized(item.body) === normalized(input.body);
}

function normalized(body: unknown) {
  return typeof body === "string" ? body.replaceAll("\r\n", "\n").trim() : null;
}
