import { describe, expect, it } from "vitest";
import { reviewProfile } from "./reviewProfile";

const FOLDER = "docs/specs/x";
const REPORT = `${FOLDER}/reviews/review-004.md`;
const DOCUMENT = `${FOLDER}/reviews/etapa.md`;

describe("Review cycle profile", () => {
  it("V-02a preserves review roles, stages, document, prompts, actions, and transitions", () => {
    expect(reviewProfile.kind).toBe("review");
    expect(reviewProfile.roles).toMatchObject({
      review: { purpose: "review", stages: ["execute", "aprovada", "ressalvas"] },
      execute: { purpose: "review_execute", stages: ["review"] },
    });
    expect(reviewProfile.stageDocumentPath(FOLDER)).toBe(DOCUMENT);
    expect(reviewProfile.prompts.reviewInitial({ folder: FOLDER, partial: false })).toContain(`Ao terminar, grave em ${DOCUMENT} a linha "etapa: execute"`);
    expect(reviewProfile.prompts.executeInitial({ folder: FOLDER, reportPath: REPORT })).toContain(`Ao terminar, grave a linha "etapa: review" em ${DOCUMENT}.`);
    expect(reviewProfile.rules.allowedActions("caveats")).toEqual(["accept", "fix"]);
    expect(reviewProfile.rules.applyStage({ state: "reviewing", role: "review", round: 1 }, "execute")).toEqual({ state: "executing", role: "execute", round: 1, verdict: "rejected", ends: false });
    expect(reviewProfile.rules.applyStage({ state: "executing", role: "execute", round: 9 }, "review")).toEqual({ state: "reviewing", role: "review", round: 10, verdict: null, ends: false });
    expect(reviewProfile.prompts.retry({ cycle: { round: 1, partial: false, tasksFolder: FOLDER, basis: "tasks" } as never, role: "execute", reportPath: REPORT, verdict: "rejected" })).toContain(REPORT);
  });
});
