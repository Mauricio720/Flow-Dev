import { afterEach, describe, expect, it, vi } from "vitest";
import { PullRequestConflicts } from "../src/application/services/worktrees/pullRequestConflicts";
import { GitHubPullRequestGateway } from "../src/infra/github/githubPullRequestGateway";
import { GitBaseBranchSource } from "../src/infra/worktrees/gitBaseBranchSource";
import { GitPullRequestMerge } from "../src/infra/worktrees/gitPullRequestMerge";
import { pullRequestWorld } from "./pull-request-merge-support";
import { cleanupTerminalFolders } from "./terminal-support";

const INPUT = { actorId: "operator", checkoutRoot: "/repo", path: "/worktree", repository: { owner: "acme", name: "repo" }, baseBranch: "release", workBranch: "flow/issue-41" };
const merge = () => new GitPullRequestMerge((deadlineMs) => new GitBaseBranchSource(deadlineMs));

afterEach(async () => { vi.restoreAllMocks(); await cleanupTerminalFolders(); });

describe("listagem dos pull requests abertos", () => {
  it("V-09c ignora o PR da própria branch do trabalho, mesmo com conflito real", async () => {
    const world = await pullRequestWorld();
    const listOpen = async () => [{ number: 90, title: "PR 90", headBranch: INPUT.workBranch }];
    const service = new PullRequestConflicts({ auth: { accessToken: async () => "user-token" } as never, gateway: { listOpen }, merge: merge() });
    expect(await service.read({ ...INPUT, checkoutRoot: world.clone, path: world.worktree, baseBranch: world.base })).toEqual([]);
  });

  it("V-09e devolve null, sem exceção, quando a API responde 403", async () => {
    const gateway = new GitHubPullRequestGateway(async () => new Response("{}", { status: 403 }), "https://api.github.test");
    const service = new PullRequestConflicts({ auth: { accessToken: async () => "user-token" } as never, gateway, merge: merge() });
    await expect(service.read(INPUT)).resolves.toBeNull();
  });

  it("V-09h lista abertos, da base, por atualização, 20 por página, com a credencial de quem agiu", async () => {
    const requests: { url: URL; authorization: string | null }[] = [];
    const gateway = new GitHubPullRequestGateway(async (url, init) => {
      requests.push({ url: new URL(String(url)), authorization: new Headers(init?.headers).get("authorization") });
      return new Response("[]", { status: 200, headers: { "content-type": "application/json" } });
    }, "https://api.github.test");
    const accessToken = vi.fn(async (userId: string) => `token-de-${userId}`);
    await new PullRequestConflicts({ auth: { accessToken }, gateway, merge: merge() }).read({ ...INPUT, actorId: "quem-agiu" });
    expect(accessToken).toHaveBeenCalledExactlyOnceWith("quem-agiu");
    expect(requests.map(({ url, authorization }) => [url.pathname, url.searchParams.toString(), authorization])).toEqual([["/repos/acme/repo/pulls", "state=open&base=release&sort=updated&per_page=20", "Bearer token-de-quem-agiu"]]);
  });
});
