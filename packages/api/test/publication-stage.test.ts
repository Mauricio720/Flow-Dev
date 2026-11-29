import { describe, expect, it } from "vitest";
import { PublicationStageLoader } from "../src/application/services/publication/publicationStageLoader";
import { publicationRecord, stageFixture } from "./publication-support";

describe("PublicationStageLoader", () => {
  it("uses the checkout branch as the base before creating the publication branch", async () => {
    const deps = stageFixture();
    const task = await deps.task({ taskId: "task-42", projectId: "project-1" });
    deps.task = async () => ({ ...task!, mode: "checkout" });
    deps.branches.inspect = async () => ({ kind: "create", from: "feature/x" });
    const stage = await new PublicationStageLoader(deps).load({ taskId: "task-42", projectId: "project-1" });
    expect(stage.defaults).toMatchObject({ baseBranch: "feature/x", createsBranchFrom: "feature/x" });
  });
  it("returns eligible defaults from the worktree origin and latest accepted cycle", async () => {
    const stage = await new PublicationStageLoader(stageFixture()).load({ taskId: "task-42", projectId: "project-1" });
    expect(stage).toMatchObject({ available: true, blockReason: null, defaults: { branch: "flow/issue-42", baseBranch: "development", createsBranchFrom: null, reference: "closes", choice: { agent: "claude", model: "opus", effort: "max" } }, latest: null, lastOpenedUrl: null, worktree: { removable: true, removeBlockReason: null, removedAt: null, removedBy: null } });
  });

  it("blocks publication until the operator accepts the review", async () => {
    const withoutReview = await new PublicationStageLoader(stageFixture({ cycleState: null })).load({ taskId: "task-42", projectId: "project-1" });
    expect(withoutReview).toMatchObject({ available: false, blockReason: "review_not_approved" });
    const afterApprovedReview = await new PublicationStageLoader(stageFixture({ cycleState: "approved" })).load({ taskId: "task-42", projectId: "project-1" });
    expect(afterApprovedReview).toMatchObject({ available: false, blockReason: "review_not_approved" });
    const afterAcceptedReview = await new PublicationStageLoader(stageFixture({ cycleState: "accepted" })).load({ taskId: "task-42", projectId: "project-1" });
    expect(afterAcceptedReview).toMatchObject({ available: true, blockReason: null });
  });

  it("shows who closed the work and hides the worktree block for work without a worktree", async () => {
    const removedAt = new Date("2026-11-28T15:00:00Z");
    const closed = stageFixture();
    closed.choices = { state: async () => ({ choice: { mode: "worktree", chosenByUserId: "operator", chosenAt: removedAt, removedAt, removedBy: "operator" }, opened: true, removedAt, removedBy: "operator", removedByName: "Ana" }) };
    expect((await new PublicationStageLoader(closed).load({ taskId: "task-42", projectId: "project-1" })).worktree).toEqual({ removable: false, removeBlockReason: null, removedAt: "2026-11-28T15:00:00.000Z", removedBy: "Ana" });
    const checkout = stageFixture();
    checkout.choices = { state: async () => ({ choice: { mode: "checkout", chosenByUserId: "operator", chosenAt: removedAt, removedAt: null, removedBy: null }, opened: true, removedAt: null, removedBy: null, removedByName: null }) };
    expect((await new PublicationStageLoader(checkout).load({ taskId: "task-42", projectId: "project-1" })).worktree).toBeNull();
  });

  it("blocks publication while a task session is running", async () => {
    const stage = await new PublicationStageLoader(stageFixture({ sessionStatus: "running" })).load({ taskId: "task-42", projectId: "project-1" });
    expect(stage).toMatchObject({ available: false, blockReason: "session_busy" });
  });

  it("shows the most recent blocked attempt while preserving the last opened PR URL", async () => {
    const stage = await new PublicationStageLoader(stageFixture({ latest: publicationRecord({ state: "blocked", prUrl: null, reason: "gh indisponível" }), lastOpened: publicationRecord() })).load({ taskId: "task-42", projectId: "project-1" });
    expect(stage.latest).toMatchObject({ state: "blocked", reason: "gh indisponível" });
    expect(stage.lastOpenedUrl).toBe("https://github.com/acme/app/pull/57");
  });
});
