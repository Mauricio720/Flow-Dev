import { afterEach, describe, expect, it } from "vitest";
import { GitRemoteBranchReader } from "../src/infra/worktrees/gitRemoteBranchReader";
import { remoteRepository } from "./remote-repository-support";
const cleanups: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(cleanups.splice(0).map((cleanup) => cleanup()));
});
describe("GitRemoteBranchReader repository casing", () => {
  it("finds the project remote when the repository name has uppercase letters", async () => {
    const world = await remoteRepository();
    cleanups.push(world.cleanup);
    const lookup = await new GitRemoteBranchReader().lookup({ checkoutRoot: world.checkoutRoot, repository: "Acme/Shop", branch: "flow/issue-41" });
    expect(lookup).toEqual({ kind: "found", remote: "upstream" });
  });
});
