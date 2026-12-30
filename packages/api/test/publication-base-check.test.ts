import { describe, expect, it } from "vitest";
import { TaskError } from "../src/application/services/tasks/taskErrors";
import { startFixture } from "./publication-support";

const input = { taskId: "task-42", projectId: "project-1", actorId: "operator", requestKey: "request-1", baseBranch: "development", choice: { agent: "claude" as const, model: "opus", effort: "max" } };

describe("publication base check", () => {
  it("refuses a worktree publication when the base conflicts", async () => {
    const fixture = startFixture({ baseResult: "conflict" });
    await expect(fixture.service.start(input)).rejects.toMatchObject({ reason: "publication_base_conflict", fieldErrors: { files: "src/a.ts" } });
    expect(fixture.records).toHaveLength(0);
    expect(fixture.events).toHaveLength(0);
  });

  it("refuses a worktree publication when the base cannot be checked", async () => {
    const fixture = startFixture({ baseResult: "unavailable" });
    await expect(fixture.service.start(input)).rejects.toMatchObject({ reason: "publication_base_unavailable" });
    expect(fixture.records).toHaveLength(0);
  });

  it("allows publication when the base is current", async () => {
    const fixture = startFixture({ baseResult: "current" });
    await expect(fixture.service.start(input)).resolves.toMatchObject({ state: "publishing" });
  });

  it.each([
    ["equal to the work branch", "flow/issue-42"],
    ["refused by git", "a..b"],
    ["empty", ""],
    ["longer than the limit", "a".repeat(256)],
  ])("refuses a base %s in the field before checking it", async (_name, baseBranch) => {
    const fixture = startFixture({ baseResult: "unavailable", rejectedName: "a..b" });
    await expect(fixture.service.start({ ...input, baseBranch })).rejects.toMatchObject({ reason: "publication_base_invalid", fieldErrors: { baseBranch: expect.any(String) } });
    expect(fixture.baseChecks).toEqual([]);
    expect(fixture.records).toHaveLength(0);
  });

  it("checks a valid base once before publishing", async () => {
    const fixture = startFixture({ baseResult: "current", rejectedName: "a..b" });
    await fixture.service.start(input);
    expect(fixture.baseChecks).toEqual(["development"]);
  });
});
