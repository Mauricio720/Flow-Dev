import { describe, expect, it } from "vitest";
import { criteriaFolder, directReviewTarget, issueReviewFolder, upcomingBasis, type ReviewPlanningFacts } from "./reviewBasis";

const CRITERIA = { id: "c1", path: "docs/specs/login-sem-senha/criterios.md", approvedBy: "Ana", approvedAt: new Date("2026-11-27T14:10:00Z") };
const direct: ReviewPlanningFacts = { route: "direct_execution", issueNumber: 42, approvedCriteria: CRITERIA };

describe("review basis", () => {
  it("uses the criteria folder and id when criteria are approved, even with withoutCriteria", () => {
    expect(directReviewTarget(direct, false)).toEqual({ basis: "criteria", folder: "docs/specs/login-sem-senha", criteriaId: "c1" });
    expect(directReviewTarget(direct, true)).toEqual({ basis: "criteria", folder: "docs/specs/login-sem-senha", criteriaId: "c1" });
  });

  it("refuses a direct review without criteria unless confirmed, then uses the Issue folder", () => {
    const withoutApproval = { ...direct, approvedCriteria: null };
    expect(() => directReviewTarget(withoutApproval, false)).toThrow(expect.objectContaining({ reason: "review_criteria_missing" }));
    expect(directReviewTarget(withoutApproval, true)).toEqual({ basis: "issue", folder: "docs/specs/issue-42", criteriaId: null });
  });

  it("derives folders and the basis shown before a cycle exists", () => {
    expect(criteriaFolder("docs/specs/a/criterios.md")).toBe("docs/specs/a");
    expect(issueReviewFolder(7)).toBe("docs/specs/issue-7");
    expect(upcomingBasis(direct)).toBe("criteria");
    expect(upcomingBasis({ ...direct, approvedCriteria: null })).toBeNull();
    expect(upcomingBasis({ ...direct, route: "prd" })).toBe("tasks");
    expect(upcomingBasis(null)).toBe("tasks");
  });
});
