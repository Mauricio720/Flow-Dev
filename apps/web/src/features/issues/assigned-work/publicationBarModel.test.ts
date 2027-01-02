import { describe, expect, it } from "vitest";
import { PR_URL, PREVIOUS_PR_URL, PUBLISH_SESSION_ID, blockedOf, openedOf, publicationOf, stageOf, worktreeOf } from "@/test/publication";
import { publicationBar } from "./publicationBarModel";

const REMOVED_AT = "2026-11-28T12:00:00.000Z";
const barOf = (stage: Parameters<typeof publicationBar>[0]["stage"], reader = false) => publicationBar({ stage, reader });

describe("publicationBar before and while publishing", () => {
  it("V-05b offers Publicar as the main action when nothing was published", () => {
    expect(barOf(stageOf())).toMatchObject({ headline: "Ainda não publicado", primary: "publish", secondary: [], primaryDisabledReason: undefined });
  });

  it("V-05b disables Publicar with the block reason", () => {
    const bar = barOf(stageOf({ available: false, blockReason: "session_busy" }));
    expect([bar.primary, bar.primaryDisabledReason]).toEqual(["publish", "Há uma sessão trabalhando agora"]);
  });

  it("V-05b offers Tentar de novo with the reason of the blocked publication", () => {
    const bar = barOf(stageOf({ latest: blockedOf() }));
    expect([bar.headline, bar.detail, bar.primary]).toEqual(["Não publicado", "gh auth status falhou; rode gh auth login", "retry"]);
  });

  it("V-05b shows Publicando… with only Abrir conversa", () => {
    const bar = barOf(stageOf({ latest: publicationOf() }));
    expect([bar.headline, bar.primary, bar.secondary, bar.sessionId]).toEqual(["Publicando…", null, ["open_conversation"], PUBLISH_SESSION_ID]);
  });
});

describe("publicationBar after the pull request", () => {
  it("V-05c offers Publicar de novo with Remover worktree and the link of the pull request", () => {
    const bar = barOf(stageOf({ latest: openedOf() }));
    expect([bar.headline, bar.primary, bar.secondary, bar.pullRequestUrl]).toEqual(["Publicado", "republish", ["remove"], PR_URL]);
    expect(bar.removeDisabledReason).toBeUndefined();
  });

  it("V-05c carries the reason that blocks Remover worktree", () => {
    const worktree = worktreeOf({ removable: false, removeBlockReason: "Há mudanças não commitadas no worktree." });
    expect(barOf(stageOf({ latest: openedOf(), worktree })).removeDisabledReason).toBe("Há mudanças não commitadas no worktree.");
  });

  it("V-05c keeps only who removed the worktree and the last pull request once it is removed", () => {
    const worktree = worktreeOf({ removedAt: REMOVED_AT, removedBy: "Ana", removable: false });
    const bar = barOf(stageOf({ latest: openedOf({ prUrl: PREVIOUS_PR_URL }), worktree }));
    expect([bar.headline, bar.primary, bar.secondary, bar.pullRequestUrl]).toEqual(["Worktree removido", null, ["pull_request"], PREVIOUS_PR_URL]);
    expect(bar.detail).toMatch(/^Removido por Ana em /);
  });

  it("V-05c gives a reader the phrase and the link, with no action", () => {
    const bar = barOf(stageOf({ latest: openedOf() }), true);
    expect([bar.headline, bar.primary, bar.secondary, bar.pullRequestUrl]).toEqual(["Publicado", null, [], PR_URL]);
  });
});

describe("V-10c publication bar with a pending map", () => {
  it.each([[2, "Falta reconciliar o mapa: 2 alvos sem decisão"], [1, "Falta reconciliar o mapa: 1 alvo sem decisão"]])("disables Publicar with %i targets left", (mapPendingTargets, reason) => {
    const bar = publicationBar({ stage: stageOf({ available: false, blockReason: "map_pending", mapPendingTargets }), reader: false });
    expect(bar).toMatchObject({ primary: "publish", primaryDisabledReason: reason });
  });
});
