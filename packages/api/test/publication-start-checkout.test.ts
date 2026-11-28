import { describe, expect, it } from "vitest";
import { startFixture } from "./publication-support";
import { mapTaskError } from "../src/controllers/taskErrorMapper";

const input = { taskId: "task-42", projectId: "project-1", actorId: "operator", requestKey: "request-1", baseBranch: "development", choice: { agent: "claude", model: "opus", effort: "max" } } as const;

describe("PublicationService.start for checkout mode", () => {
  it("does not change the folder when another session is active there", async () => {
    const fixture = startFixture({ mode: "checkout", activePath: true, branchPlan: "create" });
    await expect(fixture.service.start(input)).rejects.toMatchObject({ reason: "publication_folder_busy" });
    expect(fixture.records).toHaveLength(0);
  });

  it("refuses an existing publication branch without saving a record", async () => {
    const fixture = startFixture({ mode: "checkout", branchPlan: "branch_exists" });
    await expect(fixture.service.start(input)).rejects.toMatchObject({ reason: "publication_branch_exists" });
    expect(fixture.records).toHaveLength(0);
  });

  it("prepares the checkout branch and persists the publication", async () => {
    const fixture = startFixture({ mode: "checkout", branchPlan: "create" });
    const view = await fixture.service.start(input);
    expect(view).toMatchObject({ state: "publishing", branch: "flow/issue-42" });
    expect(fixture.events).toMatchObject([{ branchCreated: true }]);
  });

  it.each([
    ["failed", "publication_branch_failed", "Não foi possível criar a branch de publicação."],
    ["origin_unrecorded", "publication_origin_unrecorded", "A branch de publicação foi criada, mas não foi possível registrar sua origem."],
    ["branch_exists", "publication_branch_exists", "A branch flow/issue já existe."],
  ] as const)("reports prepare result %s accurately", async (prepareResult, reason, message) => {
    const fixture = startFixture({ mode: "checkout", branchPlan: "create", prepareResult });
    const error = await fixture.service.start(input).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ reason });
    expect(() => mapTaskError(error)).toThrow(message);
    expect(fixture.records).toHaveLength(0);
  });
});
