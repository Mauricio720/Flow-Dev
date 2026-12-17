import { describe, expect, it } from "vitest";
import { reviewerChoiceSchema } from "../../../schemas/terminal";
import type { CodexStatus } from "../../terminal/codexCatalog";
import { TaskError } from "../tasks/taskErrors";
import { resolveReviewerChoice } from "./reviewerChoiceCheck";

const CODEX_STATUS: CodexStatus = { available: true, reason: null, version: "0.9", refreshedAt: "2026-12-16T10:00:00Z", models: [{ id: "gpt-5", label: "GPT-5", isDefault: true, efforts: ["low", "high"], defaultEffort: "high" }] };
const validation = { agents: new Set(["claude", "codex"] as const), catalog: { codexStatus: async () => CODEX_STATUS } };
const TASK_ID = "6d1f1d5c-0d4e-4c63-a1a4-0d6a6f2d3b11";

async function rejection(promise: Promise<unknown>) {
  return promise.then(() => null, (error: unknown) => error as TaskError);
}

describe("reviewer choice", () => {
  it("V-04f rejects an extra key and the other mode without a choice", () => {
    expect(reviewerChoiceSchema.safeParse({ mode: "same", choice: { agent: "claude", model: "opus", effort: "max" } }).success).toBe(false);
    expect(reviewerChoiceSchema.safeParse({ mode: "other" }).success).toBe(false);
    expect(reviewerChoiceSchema.safeParse({ mode: "other", choice: { agent: "codex", model: "gpt-5", effort: "high" } }).success).toBe(true);
    expect(reviewerChoiceSchema.safeParse({ mode: "same" }).success).toBe(true);
  });

  it("V-04f turns a missing or same reviewer into the same-model record", async () => {
    expect(await resolveReviewerChoice({ taskId: TASK_ID })).toEqual({ mode: "same" });
    expect(await resolveReviewerChoice({ reviewer: { mode: "same" }, taskId: TASK_ID })).toEqual({ mode: "same" });
  });

  it("V-04f accepts a catalog choice and keeps it as the record", async () => {
    const reviewer = { mode: "other" as const, choice: { agent: "codex" as const, model: "gpt-5", effort: "high" } };
    expect(await resolveReviewerChoice({ reviewer, taskId: TASK_ID, validation })).toEqual({ mode: "other", agent: "codex", model: "gpt-5", effort: "high" });
  });

  it("V-04f refuses a Codex model outside the catalog with the review wording", async () => {
    const reviewer = { mode: "other" as const, choice: { agent: "codex" as const, model: "gpt-4", effort: "high" } };
    const error = await rejection(resolveReviewerChoice({ reviewer, taskId: TASK_ID, validation }));
    expect(error).toBeInstanceOf(TaskError);
    expect(error).toMatchObject({ reason: "model_unavailable", fieldErrors: { message: "O modelo gpt-4 não está mais disponível no Codex. Troque o modelo da revisão." } });
  });

  it("V-04f refuses an unknown effort", async () => {
    const reviewer = { mode: "other" as const, choice: { agent: "claude" as const, model: "opus", effort: "turbo" } };
    expect(await rejection(resolveReviewerChoice({ reviewer, taskId: TASK_ID, validation }))).toMatchObject({ reason: "choice_invalid" });
  });
});
