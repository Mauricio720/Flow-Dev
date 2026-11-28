import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { PR_URL, blockedOf, openedOf, publicationOf, stageOf } from "@/test/publication";
import { actionButtons, mountPublication as mount } from "@/test/publicationStage";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";

const selected = (label: string) => (screen.getByLabelText(label) as HTMLSelectElement).selectedOptions[0]!.text;

describe("PublicationStage form", () => {
  beforeEach(() => {
    taskApi.review.get.query.mockResolvedValue({ agents: AGENTS } as never);
    taskApi.publication.start.mutate.mockResolvedValue(publicationOf());
  });

  it("V-09a shows the branch, the editable base, the reference and the agent, and publishes with the edited base", async () => {
    await mount(stageOf());
    expect(screen.getByText("flow/issue-42")).toBeTruthy();
    expect((screen.getByLabelText("Base do PR") as HTMLInputElement).value).toBe("development");
    expect(screen.getByText("Fecha a Issue #42")).toBeTruthy();
    expect([selected("Agente"), selected("Modelo"), selected("Esforço")]).toEqual(["Claude Code", "Opus", "Máximo"]);
    const publish = screen.getByRole("button", { name: "Publicar" }) as HTMLButtonElement;
    expect(publish.disabled).toBe(false);
    expect(screen.getByText("Ainda não publicado").closest("[aria-live='polite']")).not.toBeNull();
    await userEvent.clear(screen.getByLabelText("Base do PR"));
    await userEvent.type(screen.getByLabelText("Base do PR"), "main");
    await userEvent.click(publish);
    expect(taskApi.publication.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ baseBranch: "main", choice: { agent: "claude", model: "opus", effort: "max" }, requestKey: expect.any(String) }));
  });

  it("V-09a disables Publicar and shows the reason when the review was not approved", async () => {
    await mount(stageOf({ available: false, blockReason: "review_not_approved", latest: blockedOf() }));
    expect((screen.getByRole("button", { name: "Tentar de novo" }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Publique depois de uma revisão aprovada")).toBeTruthy();
  });

  it("V-09a tells the operator which branch will be created when the work has no worktree", async () => {
    await mount(stageOf({ worktree: null, defaults: { ...stageOf().defaults, baseBranch: "feature/x", createsBranchFrom: "feature/x" } }));
    expect(screen.getByText("Será criada a branch flow/issue-42 a partir de feature/x")).toBeTruthy();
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
