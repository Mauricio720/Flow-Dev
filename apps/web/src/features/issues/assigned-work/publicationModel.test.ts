import { describe, expect, it } from "vitest";
import { blockedOf, openedOf, publicationOf, stageOf, worktreeOf } from "@/test/publication";
import { blockReasonText, referenceText } from "./publicationCopy";
import { publicationTabState, publishBlockText, removeBlockText, visibleActions } from "./publicationModel";

describe("publicationTabState with an execution review", () => {
  it("stays pending, not waiting for you, while the execution review has not finished", () => {
    expect(publicationTabState(stageOf({ available: false, blockReason: "execution_review_pending" }))).toBe("pending");
    expect(blockReasonText("execution_review_pending")).toBe("Publique depois da revisão da execução aprovada ou das pendências aceitas.");
  });
});

describe("publicationTabState", () => {
  it("follows the tab states of §7.2", () => {
    expect(publicationTabState(stageOf())).toBe("yours");
    expect(publicationTabState(stageOf({ available: false, blockReason: "session_busy", latest: blockedOf() }))).toBe("yours");
    expect(publicationTabState(stageOf({ available: false, blockReason: "publishing", latest: publicationOf() }))).toBe("current");
    expect(publicationTabState(stageOf({ latest: openedOf() }))).toBe("done");
    expect(publicationTabState(stageOf({ available: false, blockReason: "work_closed", latest: openedOf(), worktree: worktreeOf({ removable: false, removedAt: "2026-11-28T11:00:00.000Z", removedBy: "Ana" }) }))).toBe("done");
  });

  it("hides the tab while publication is neither available nor started", () => {
    expect(publicationTabState(stageOf({ available: false, blockReason: "review_not_approved" }))).toBeNull();
    expect(publicationTabState(stageOf({ available: false, blockReason: "no_issue" }))).toBeNull();
  });

  it("shows the tab with its reason when an approved work is blocked before publishing", () => {
    expect(publicationTabState(stageOf({ available: false, blockReason: "session_busy" }))).toBe("yours");
  });
});

describe("visibleActions", () => {
  it("offers the actions of §7.1 to the operator", () => {
    expect(visibleActions(stageOf(), false)).toEqual(["publish"]);
    expect(visibleActions(stageOf({ latest: publicationOf() }), false)).toEqual([]);
    expect(visibleActions(stageOf({ latest: openedOf() }), false)).toEqual(["republish", "remove"]);
    expect(visibleActions(stageOf({ latest: openedOf(), worktree: null }), false)).toEqual(["republish"]);
    expect(visibleActions(stageOf({ latest: blockedOf() }), false)).toEqual(["retry"]);
  });

  it("returns no action for a reader nor for a closed work", () => {
    for (const latest of [null, publicationOf(), openedOf(), blockedOf()]) expect(visibleActions(stageOf({ latest }), true)).toEqual([]);
    expect(visibleActions(stageOf({ latest: openedOf(), worktree: worktreeOf({ removable: false, removedAt: "2026-11-28T11:00:00.000Z" }) }), false)).toEqual([]);
  });
});

describe("publication texts", () => {
  it("writes the reasons of §5 exactly", () => {
    expect(blockReasonText("review_not_approved")).toBe("Publique depois de uma revisão aprovada");
    expect(blockReasonText("session_busy")).toBe("Há uma sessão trabalhando agora");
    expect(blockReasonText("work_closed")).toBe("O trabalho local foi encerrado");
    expect(removeBlockText(stageOf({ worktree: worktreeOf({ removable: false, removeBlockReason: "Há mudanças não commitadas no worktree" }) }))).toBe("Há mudanças não commitadas no worktree");
  });

  it("says whether the PR closes the Issue", () => {
    expect(referenceText("closes", 42)).toBe("Fecha a Issue #42");
    expect(referenceText("refs", 42)).toBe("Mantém a Issue #42 aberta");
  });
});

describe("publication blocked by the Regression", () => {
  it.each([
    ["regression_pending", "Publique depois da Regressão aprovada ou aceita"],
    ["regression_stale", "O código mudou depois da Regressão. Rode de novo ou aceite as mudanças."],
    ["regression_unknown", "Não foi possível conferir se o código mudou"],
  ] as const)("V-09c explains %s with the spec text", (reason, text) => {
    const stage = stageOf({ available: false, blockReason: reason });
    expect(blockReasonText(reason)).toBe(text);
    expect(publishBlockText(stage)).toBe(text);
  });
});
