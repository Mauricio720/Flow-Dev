import { afterEach, describe, expect, it } from "vitest";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { closeTaskFixture } from "./task-api-support";
import { world } from "./terminal-tracking-support";

afterEach(closeTaskFixture);

function publicationInput(setup: Awaited<ReturnType<typeof world>>["setup"], requestKey: string, hostId = "host-a") {
  return { taskId: setup.taskId, projectId: setup.project.id, hostId, startedBy: setup.ownerId, requestKey, agent: "claude" as const, model: "claude-opus-4", effort: "max", branch: "flow/issue-42", baseBranch: "development", issueReference: "closes" as const };
}

describe("DrizzlePublicationDao", () => {
  it("allows only one concurrent publishing row per task", async () => {
    const { setup } = await world();
    const dao = new DrizzlePublicationDao(setup.database);
    const results = await Promise.all([dao.insertPublishing(publicationInput(setup, crypto.randomUUID())), dao.insertPublishing(publicationInput(setup, crypto.randomUUID()))]);
    expect(results.filter((result) => result === "conflict")).toHaveLength(1);
    expect(results.filter((result) => result !== "conflict")).toHaveLength(1);
    expect(await dao.listPublishingForHost("host-a")).toHaveLength(1);
    expect(await dao.listPublishingForHost("host-b")).toHaveLength(0);
  });

  it("finishes only at the matching revision and lists only active rows for a host", async () => {
    const { setup } = await world();
    const dao = new DrizzlePublicationDao(setup.database);
    const inserted = await dao.insertPublishing(publicationInput(setup, crypto.randomUUID()));
    if (inserted === "conflict") throw new Error("Unexpected publication conflict");
    const completion = { id: inserted.id, revision: inserted.revision, state: "opened" as const, prUrl: "https://github.com/acme/app/pull/57", reason: null, report: "OPENED", at: new Date("2026-01-01T00:00:00Z") };
    expect(await dao.finish({ ...completion, revision: inserted.revision - 1 })).toBe(false);
    expect((await dao.latestForTask(setup.taskId))?.state).toBe("publishing");
    expect(await dao.finish(completion)).toBe(true);
    expect(await dao.listPublishingForHost("host-a")).toEqual([]);
  });
});
