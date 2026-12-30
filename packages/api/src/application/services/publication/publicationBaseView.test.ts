import { describe, expect, it } from "vitest";
import { publicationBaseView, shownBaseRecord } from "./publicationBaseView";

const record = { id: "base-1", taskId: "task-1", cycleId: null, round: null, publicationId: null, moment: "publication" as const, baseBranch: "release", baseSha: "a".repeat(40), result: "conflict" as const, files: [{ path: "src/a.ts", decision: null, reason: null }], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null, createdAt: new Date("2026-12-29T12:00:00Z"), finishedAt: null };

describe("publicationBaseView", () => {
  it("V-07i blocks only a publication conflict when the task has a worktree", () => {
    expect(publicationBaseView(record, true)?.blocking).toBe(true);
    expect(publicationBaseView(record, false)?.blocking).toBe(false);
    expect(publicationBaseView({ ...record, moment: "opened" }, true)?.blocking).toBe(false);
  });
});

describe("shownBaseRecord", () => {
  const pullRequests = [{ number: 90, title: "Outro", files: ["src/b.ts"] }];
  const publication = { ...record, pullRequests };
  const opened = { ...record, id: "base-2", moment: "opened" as const, createdAt: new Date("2026-12-29T12:05:00Z") };

  it("V-11l shows the opened check newer than the publication one, keeping the pull request warnings", () => {
    expect(shownBaseRecord(publication, opened)).toMatchObject({ id: "base-2", moment: "opened", result: "conflict", pullRequests });
  });

  it("goes back to the publication check once a newer attempt exists", () => {
    expect(shownBaseRecord({ ...publication, createdAt: new Date("2026-12-29T12:10:00Z") }, opened)?.id).toBe("base-1");
  });
});
