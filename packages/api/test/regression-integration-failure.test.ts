import { describe, expect, it, vi } from "vitest";
import { WorkBaseResolution } from "../src/application/services/worktrees/workBaseResolution";

describe("regression integration restoration", () => {
  it("restores the integration backup and records the failure", async () => {
    const restore = vi.fn(async () => true);
    const finish = vi.fn(async () => null);
    const record = { id: "integration-1", taskId: "task-1", cycleId: "cycle-1", round: 1, publicationId: null, moment: "regression" as const, baseBranch: "main", baseSha: "a".repeat(40), result: "resolving" as const, files: [{ path: "src/a.ts", decision: null, reason: null }], extraFiles: [], pullRequests: null, backupRef: null, mergedTree: null, failure: null, createdAt: new Date(), finishedAt: null };
    const resolution = new WorkBaseResolution({
      work: { integrate: async () => ({ kind: "ready", codeTree: null }) },
      tasks: async () => ({ issueNumber: 41, repository: { owner: "acme", name: "repo" }, checkoutRoot: "/tmp/checkout", checkoutPath: "/tmp/worktree", mode: "worktree" }),
      integrator: { check: vi.fn(), begin: vi.fn(), complete: vi.fn(), restore, discard: vi.fn() },
      integrations: { listForCycle: async () => [record], finish, insert: vi.fn(), setFiles: vi.fn(), setPullRequests: vi.fn(), openForTask: vi.fn(), latest: vi.fn(), idsForTask: vi.fn() },
      code: { current: async () => "tree" },
      log: { finished: vi.fn() },
    });
    const result = await resolution.restore({ taskId: record.taskId, projectId: "project-1", cycleId: record.cycleId!, operatorId: "user-1", failure: "A sessão terminou sem a etapa integrada." });
    expect(result).toBe(true);
    expect(restore).toHaveBeenCalledWith(expect.objectContaining({ id: record.id, baseSha: record.baseSha, files: ["src/a.ts"] }));
    expect(finish).toHaveBeenCalledWith({ id: record.id, result: "failed", failure: "A sessão terminou sem a etapa integrada." });
  });
});
