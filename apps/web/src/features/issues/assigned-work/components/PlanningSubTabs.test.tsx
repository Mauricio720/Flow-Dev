import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { routeSwitchOf } from "@/test/session";
import { planningActionsOf as actions, renderPlanning } from "@/test/planningStage";
import { approvedDetail, planningOf, publishedDetail, reviewDetail } from "@/test/tasks";

const SUB_TABS = { name: "Seções do Planejamento" };
const selectedSubTab = () => within(screen.getByRole("tablist", SUB_TABS)).getByRole("tab", { selected: true }).textContent;
const awaiting = () => ({ ...publishedDetail(), planning: planningOf({ status: "awaiting", eligibility: { canStart: true, reason: null } }) });
const switched = () => {
  const detail = approvedDetail();
  return { ...detail, planning: { ...detail.planning, routeSwitch: routeSwitchOf({ state: "confirmed", decidedBy: "Ana", decidedAt: "2026-11-25T13:06:00.000Z" }).proposal as never } };
};

describe("Planning sub-tabs", () => {
  it("V-08b opens on Decisão with the decision, the route switch and Onde trabalhar, and no timeline", () => {
    renderPlanning({ detail: switched(), actions: actions() });
    expect(within(screen.getByRole("tablist", SUB_TABS)).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Decisão", "Linha do tempo"]);
    expect(selectedSubTab()).toBe("Decisão");
    expect(screen.getByRole("article", { name: "Decisão de planejamento" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Troca de rota" })).toBeTruthy();
    expect(screen.getByRole("region", { name: "Onde trabalhar" })).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Linha do tempo do planejamento" })).toBeNull();
  });

  it("V-08b shows the stop track only in Linha do tempo", async () => {
    renderPlanning({ detail: reviewDetail(), actions: actions() });
    await userEvent.click(screen.getByRole("tab", { name: "Linha do tempo" }));
    const track = screen.getByRole("list", { name: "Linha do tempo do planejamento" });
    expect(within(track).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(screen.queryByRole("article", { name: "Decisão de planejamento" })).toBeNull();
  });

  it("V-08b opens on Decisão in every planning state", () => {
    for (const detail of [awaiting(), reviewDetail(), approvedDetail()]) {
      const view = renderPlanning({ detail, actions: actions() });
      expect(selectedSubTab()).toBe("Decisão");
      view.unmount();
    }
  });

  it("opens the route selector in Decisão when Alterar rota is used from Linha do tempo", async () => {
    renderPlanning({ detail: reviewDetail(), actions: actions() });
    await userEvent.click(screen.getByRole("tab", { name: "Linha do tempo" }));
    await userEvent.click(screen.getByRole("button", { name: "Alterar rota" }));
    expect(selectedSubTab()).toBe("Decisão");
    expect(screen.getByRole("group", { name: "Rota do planejamento" })).toBeTruthy();
  });
});
