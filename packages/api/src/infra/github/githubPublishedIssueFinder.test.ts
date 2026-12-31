import { describe, expect, it, vi } from "vitest";
import { RepositoryUnavailableError } from "../../application/github/repositoryErrors";
import { GitHubPublishedIssueFinder } from "./githubPublishedIssueFinder";

const dispatchedAt = new Date("2026-10-01T12:00:00Z");
const input = { repositoryId: "202", owner: "acme", name: "cart", token: "personal-token", publisherGithubId: "501", title: "Corrigir total", body: "## Contexto\n\nTotal", dispatchedAt };
const issue = { id: 4101, node_id: "ISSUE41", number: 41, title: input.title, body: input.body, html_url: "https://github.com/acme/cart/issues/41", created_at: "2026-10-01T12:00:01Z", user: { id: 501 }, assignees: [{ id: 501 }] };
const finderOf = (items: unknown[]) => new GitHubPublishedIssueFinder(vi.fn<typeof fetch>(async () => Response.json(items)));

describe("GitHubPublishedIssueFinder", () => {
  it("returns the receipt of the Issue created by the publisher after dispatch", async () => {
    await expect(finderOf([issue]).find(input)).resolves.toMatchObject({ number: 41, nodeId: "ISSUE41", assigneeGithubIds: ["501"] });
  });

  it("still recognizes the Issue when its title was edited on GitHub", async () => {
    await expect(finderOf([{ ...issue, title: "Outro", body: input.body.replaceAll("\n", "\r\n") }]).find(input)).resolves.toMatchObject({ number: 41 });
  });

  it.each([
    ["an older Issue", { created_at: "2026-09-30T12:00:00Z" }],
    ["another author", { user: { id: 999 } }],
    ["a pull request", { pull_request: {} }],
    ["different content", { title: "Outro", body: "Outro" }],
  ])("ignores %s", async (_case, change) => {
    await expect(finderOf([{ ...issue, ...change }]).find(input)).resolves.toBeNull();
  });

  it("reads the next page before concluding the Issue is absent", async () => {
    const other = Array.from({ length: 100 }, () => ({ ...issue, title: "Outro", body: "Outro" }));
    const fetcher = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json(other)).mockResolvedValueOnce(Response.json([issue]));
    await expect(new GitHubPublishedIssueFinder(fetcher).find(input)).resolves.toMatchObject({ number: 41 });
  });

  it("never reports absence when GitHub fails", async () => {
    const finder = new GitHubPublishedIssueFinder(async () => new Response("", { status: 503 }));
    await expect(finder.find(input)).rejects.toBeInstanceOf(RepositoryUnavailableError);
  });
});
