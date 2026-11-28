import { describe, expect, it } from "vitest";
import { isSessionBusy, publicationBlockReason, type EligibilityInput } from "./publicationRules";

const ready: EligibilityInput = { hasIssue: true, workClosed: false, publishing: false, sessionBusy: false, latestCycle: { state: "approved", partial: false } };

describe("publication eligibility", () => {
  it.each(["approved", "accepted"] as const)("allows a finished review in state %s on every route", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: { state, partial: false } })).toBeNull();
  });

  it.each(["stopped", "failed", "reviewing", "executing", "caveats"] as const)("requires the latest cycle to be approved or accepted when it is %s", (state) => {
    expect(publicationBlockReason({ ...ready, latestCycle: { state, partial: false } })).toBe("review_not_approved");
  });

  it("requires a review cycle even when a direct session has finished", () => {
    expect(publicationBlockReason({ ...ready, latestCycle: null })).toBe("review_not_approved");
  });

  it.each(["opening", "running", "unconfirmed", "asking"] as const)("treats %s sessions as busy", (status) => {
    expect(isSessionBusy(status)).toBe(true);
  });

  it.each(["waiting", "interrupted", "ended", "launch_failed"] as const)("treats %s sessions as not busy", (status) => {
    expect(isSessionBusy(status)).toBe(false);
  });

  it("uses work closure, publication, session, and review priority after issue presence", () => {
    expect(publicationBlockReason({ ...ready, workClosed: true, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("work_closed");
    expect(publicationBlockReason({ ...ready, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("publishing");
    expect(publicationBlockReason({ ...ready, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("session_busy");
    expect(publicationBlockReason({ ...ready, latestCycle: { state: "stopped", partial: false } })).toBe("review_not_approved");
  });

  it("prioritizes no issue over every other block reason", () => {
    expect(publicationBlockReason({ ...ready, hasIssue: false, workClosed: true, publishing: true, sessionBusy: true, latestCycle: { state: "stopped", partial: false } })).toBe("no_issue");
  });

  it("requires the newest cycle instead of reusing an older approval", () => {
    const newestCycle = { state: "reviewing", partial: false } as const;
    expect(publicationBlockReason({ ...ready, latestCycle: newestCycle })).toBe("review_not_approved");
  });
});
