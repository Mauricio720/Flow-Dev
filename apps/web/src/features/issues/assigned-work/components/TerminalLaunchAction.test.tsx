import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { planningActionsOf as actions, renderPlanning } from "@/test/planningStage";
import { approvedDetail, reviewDetail } from "@/test/tasks";
import { withOperatorPermissions } from "../planningPermissions";

const ACTION = { name: "Iniciar sessão" };

describe("Iniciar sessão action", () => {
  it("V-09a shows the action to the operator once the planning is approved", () => {
    renderPlanning({ detail: withOperatorPermissions(approvedDetail(undefined, false)), actions: actions() });
    expect(screen.getByRole("button", ACTION)).toBeTruthy();
  });

  it("V-09a hides the action while a redone planning is still in review (B-01)", () => {
    renderPlanning({ detail: withOperatorPermissions(reviewDetail()), actions: actions() });
    expect(screen.queryByRole("button", ACTION)).toBeNull();
  });

  it("V-09a hides the action from a person who is not the operator", () => {
    renderPlanning({ detail: approvedDetail(undefined, false), actions: null });
    expect(screen.queryByRole("button", ACTION)).toBeNull();
    renderPlanning({ detail: approvedDetail(undefined, false), actions: actions() });
    expect(screen.queryByRole("button", ACTION)).toBeNull();
  });

  it("V-W19 keeps the action disabled until the operator chooses where to work", () => {
    const pending = { ...approvedDetail(undefined, false), worktree: { mode: null, locked: false, branch: "flow/issue-41", chosenAt: null, baseStart: null } };
    renderPlanning({ detail: withOperatorPermissions(pending), actions: actions() });
    expect((screen.getByRole("button", ACTION) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("Escolha onde trabalhar antes de iniciar a primeira sessão.")).toBeTruthy();
  });

  it("derives the permission from an approved decision only", () => {
    expect(withOperatorPermissions(approvedDetail(undefined, false)).planning.permissions.canOpenTerminal).toBe(true);
    expect(withOperatorPermissions(reviewDetail()).planning.permissions.canOpenTerminal).toBe(false);
  });
});
