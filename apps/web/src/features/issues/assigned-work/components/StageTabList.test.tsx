import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { StageTab } from "../stageTabs";
import { StageTabList } from "./StageTabList";

const LIST_WIDTH = 300;
const TAB_WIDTH = 100;
const IDS = ["planning", "spec", "tasks", "review", "details"];
const TABS: StageTab[] = IDS.map((id) => ({ id, label: id, state: "done", panel: null, bar: { headline: id } }));

const list = (activeId: string, tabs = TABS) => <StageTabList tabs={tabs} activeId={activeId} panelId="painel" canAct onPick={vi.fn()} />;
const scrollOf = () => screen.getByRole("tablist").scrollLeft;

function mockLayout() {
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(LIST_WIDTH);
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(TAB_WIDTH);
  vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (this: HTMLElement) {
    return Math.max(0, IDS.indexOf(this.id.replace("stage-tab-", ""))) * TAB_WIDTH;
  });
}

afterEach(() => vi.restoreAllMocks());

describe("CA-21 StageTabList", () => {
  it("brings the selected stage into view at both ends", () => {
    mockLayout();
    const { rerender } = render(list("details"));
    expect(scrollOf()).toBe(208);
    rerender(list("spec"));
    expect(scrollOf()).toBe(92);
  });

  it("does not move when the selected stage is already in view", () => {
    mockLayout();
    render(list("spec"));
    expect(scrollOf()).toBe(0);
  });

  it("renders nothing to reveal when the selected stage is not in the list", () => {
    mockLayout();
    render(list("qa"));
    expect(scrollOf()).toBe(0);
  });
});
