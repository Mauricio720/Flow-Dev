import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PR_URL, blockedOf, openedOf, publicationOf, stageOf } from "@/test/publication";
import { actionButtons, mountPublication as mount, openPublishDialog } from "@/test/publicationStage";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";

const selected = (dialog: HTMLElement, label: string) => (within(dialog).getByLabelText(label) as HTMLSelectElement).selectedOptions[0]!.text;

describe("PublicationStage form", () => {
  beforeEach(() => {
    taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
    taskApi.publication.start.mutate.mockResolvedValue(publicationOf());
  });

  it("V-05d V-09a shows the branch, the editable base, the reference and the agent, and publishes with the edited base", async () => {
    await mount(stageOf());
    expect(screen.getByText("Ainda não publicado").closest("[aria-live='polite']")).not.toBeNull();
    const dialog = await openPublishDialog("Publicar");
    expect(within(dialog).getByText("flow/issue-42")).toBeTruthy();
    expect((within(dialog).getByLabelText("Base do PR") as HTMLInputElement).value).toBe("development");
    expect(within(dialog).getByText("Fecha a Issue #42")).toBeTruthy();
    expect([selected(dialog, "Agente"), selected(dialog, "Modelo"), selected(dialog, "Esforço")]).toEqual(["Claude Code", "Opus", "Máximo"]);
    await userEvent.clear(within(dialog).getByLabelText("Base do PR"));
    await userEvent.type(within(dialog).getByLabelText("Base do PR"), "main");
    await userEvent.click(within(dialog).getByRole("button", { name: "Publicar" }));
    expect(taskApi.publication.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ baseBranch: "main", choice: { agent: "claude", model: "opus", effort: "max" }, requestKey: expect.any(String) }));
  });

  it("V-09a disables Publicar and shows the reason when the review was not approved", async () => {
    await mount(stageOf({ available: false, blockReason: "review_not_approved", latest: blockedOf() }));
    expect((screen.getByRole("button", { name: "Tentar de novo" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Publique depois de uma revisão aprovada")).toBeTruthy();
  });

  it("V-09a tells the operator which branch will be created when the work has no worktree", async () => {
    await mount(stageOf({ worktree: null, defaults: { ...stageOf().defaults, baseBranch: "feature/x", createsBranchFrom: "feature/x" } }));
    const dialog = await openPublishDialog("Publicar");
    expect(within(dialog).getByText("Será criada a branch flow/issue-42 a partir de feature/x")).toBeTruthy();
  });
});

describe("PublicationStage for a reader", () => {
  it("V-09f shows every state without actions nor editable fields", async () => {
    const cases = [[null, "Ainda não publicado"], [publicationOf(), "Publicando…"], [openedOf(), "Publicado"], [blockedOf(), "Não publicado"]] as const;
    for (const [latest, headline] of cases) {
      await mount(stageOf({ latest }), true);
      expect(screen.getByText(headline)).toBeTruthy();
      expect(actionButtons()).toEqual([]);
      expect(screen.queryAllByRole("textbox")).toEqual([]);
      expect(screen.queryAllByRole("combobox")).toEqual([]);
      cleanup();
    }
  });

  it("V-09f keeps the states and the PR link visible", async () => {
    await mount(stageOf({ latest: openedOf() }), true);
    expect(screen.getByText("Publicado")).toBeTruthy();
    expect(screen.getByRole("link", { name: "PR #57" }).getAttribute("href")).toBe(PR_URL);
    expect(taskApi.review.get.query).not.toHaveBeenCalled();
  });
});
