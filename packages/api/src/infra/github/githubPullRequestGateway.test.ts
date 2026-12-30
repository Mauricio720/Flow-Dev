import { describe, expect, it } from "vitest";
import { GitHubPullRequestGateway } from "./githubPullRequestGateway";

const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });

describe("GitHub pull request gateway", () => {
  it("lists the 20 recently updated open pull requests for the selected base", async () => {
    let requestUrl = "";
    let authorization = "";
    const gateway = new GitHubPullRequestGateway(async (input, init) => {
      requestUrl = String(input);
      authorization = new Headers(init?.headers).get("authorization") ?? "";
      return response([{ number: 90, title: "Review work", head: { ref: "feature" } }]);
    }, "https://api.github.test");
    const pullRequests = await gateway.listOpen({ token: "user-token", owner: "acme", name: "repo", baseBranch: "release" });
    expect(new URL(requestUrl).searchParams.toString()).toBe("state=open&base=release&sort=updated&per_page=20");
    expect(authorization).toBe("Bearer user-token");
    expect(pullRequests).toEqual([{ number: 90, title: "Review work", headBranch: "feature" }]);
  });
});
