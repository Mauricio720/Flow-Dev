import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PREVIOUS_PR_URL, PR_URL, blockedOf, openedOf, publicationOf, stageOf, worktreeOf } from "@/test/publication";
import { actionButtons, mountPublication as mount, openPublishDialog } from "@/test/publicationStage";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";

const REMOVED_AT = "2026-11-28T11:00:00.000Z";
const removedStage = (patch = {}) => stageOf({ available: false, blockReason: "work_closed", latest: openedOf(), worktree: worktreeOf({ removable: false, removedAt: REMOVED_AT, removedBy: "Ana" }), ...patch });
const textList = (heading: string) => within(screen.getByRole("heading", { name: heading }).parentElement!).getAllByRole("listitem").map((item) => item.textContent);

describe("PublicationStage results", () => {
  beforeEach(() => {
    taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
    taskApi.publication.start.mutate.mockResolvedValue(publicationOf());
  });

  it("V-09c shows Publicado with the PR link, the commits, what was left out and the next actions", async () => {
    await mount(stageOf({ latest: openedOf({ commits: ["feat(web): add publication stage", "test(web): cover publication"], leftOut: [".env.local"] }), lastOpenedUrl: PR_URL }));
    expect(screen.getByText("Publicado")).toBeTruthy();
    expect(screen.getByRole("link", { name: "PR #57" }).getAttribute("href")).toBe("https://github.com/acme/app/pull/57");
    expect(textList("Commits")).toEqual(["feat(web): add publication stage", "test(web): cover publication"]);
    expect(textList("Deixados de fora")).toEqual([".env.local"]);
    expect(actionButtons()).toEqual(["Remover worktree", "Publicar de novo"]);
  });

  it("V-09d shows Não publicado with the reason, the commit, the previous PR and retries with a new key", async () => {
    await mount(stageOf({ latest: blockedOf({ commits: ["feat(api): publish"] }), lastOpenedUrl: PREVIOUS_PR_URL }));
    expect(screen.getByText("Não publicado")).toBeTruthy();
    expect(screen.getByText("gh auth status falhou; rode gh auth login")).toBeTruthy();
    expect(textList("Commits")).toEqual(["feat(api): publish"]);
    expect(screen.getByRole("link", { name: "PR #51" }).getAttribute("href")).toBe(PREVIOUS_PR_URL);
    await userEvent.click(within(await openPublishDialog("Tentar de novo")).getByRole("button", { name: "Tentar de novo" }));
    await userEvent.click(within(await openPublishDialog("Tentar de novo")).getByRole("button", { name: "Tentar de novo" }));
    const keys = taskApi.publication.start.mutate.mock.calls.map(([input]) => input.requestKey);
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(2);
  });

  it("V-09e shows Worktree removido with the PR, who removed it and when, and no action", async () => {
    await mount(removedStage());
    expect(screen.getByText("Worktree removido")).toBeTruthy();
    expect(screen.getByRole("link", { name: "PR #57" })).toBeTruthy();
    expect(screen.getByText(/^Removido por Ana em /)).toBeTruthy();
    expect(actionButtons()).toEqual([]);
  });

  it("V-05e V-09h asks for confirmation before removing and explains why removal is disabled", async () => {
    taskApi.worktree.remove.mutate.mockResolvedValue({ ...removedStage(), branchWarning: null });
    await mount(stageOf({ latest: openedOf() }));
    await userEvent.click(screen.getByRole("button", { name: "Remover worktree" }));
    expect(taskApi.worktree.remove.mutate).not.toHaveBeenCalled();
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remover" }));
    expect(taskApi.worktree.remove.mutate).toHaveBeenCalledWith(expect.objectContaining({ requestKey: expect.any(String) }));
    expect(screen.getByText("Worktree removido")).toBeTruthy();
  });

  it("V-05e V-09h disables Remover worktree with the visible reason linked by aria-describedby", async () => {
    await mount(stageOf({ latest: openedOf(), worktree: worktreeOf({ removable: false, removeBlockReason: "Há mudanças não commitadas no worktree" }) }));
    const remove = screen.getByRole("button", { name: "Remover worktree" }) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(screen.getByText("Há mudanças não commitadas no worktree").id).toBe(remove.getAttribute("aria-describedby"));
  });

  it("V-09i shows the branch warning returned by the removal", async () => {
    const warning = "Worktree removido; a branch flow/issue-42 não pôde ser apagada: error: cannot lock ref 'refs/heads/flow/issue-42'";
    taskApi.worktree.remove.mutate.mockResolvedValue({ ...removedStage(), branchWarning: warning });
    await mount(stageOf({ latest: openedOf() }));
    await userEvent.click(screen.getByRole("button", { name: "Remover worktree" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remover" }));
    expect(screen.getByText(warning)).toBeTruthy();
  });
});
