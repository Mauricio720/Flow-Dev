import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { StageSubTabs } from "./StageSubTabs";

const ITEMS = [
  { id: "one", label: "Primeira", panel: <p>Painel um</p> },
  { id: "two", label: "Segunda", disabled: true, panel: <p>Painel dois</p> },
  { id: "three", label: "Terceira", panel: <p>Painel três</p> },
];

describe("StageSubTabs", () => {
  it("V-08a moves selection and focus with the arrow keys skipping the disabled tab", async () => {
    render(<StageSubTabs items={ITEMS} flowId="one" label="Seções da etapa" />);
    expect(screen.getByRole("tablist", { name: "Seções da etapa" })).toBeDefined();
    screen.getByRole("tab", { name: "Primeira" }).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Terceira", selected: true })).toBe(document.activeElement);
    expect(screen.getByText("Painel três")).toBeDefined();
    await userEvent.keyboard("{ArrowLeft}");
    expect(screen.getByRole("tab", { name: "Primeira", selected: true })).toBe(document.activeElement);
    expect(screen.getByText("Painel um")).toBeDefined();
  });

  it("V-08a switches the panel on click and follows the flow id when it changes", async () => {
    const { rerender } = render(<StageSubTabs items={ITEMS} flowId="one" label="Seções da etapa" />);
    await userEvent.click(screen.getByRole("tab", { name: "Terceira" }));
    expect(screen.getByText("Painel três")).toBeDefined();
    expect(screen.queryByText("Painel um")).toBeNull();
    const allEnabled = ITEMS.map((item) => ({ ...item, disabled: false }));
    rerender(<StageSubTabs items={allEnabled} flowId="one" label="Seções da etapa" />);
    expect(screen.getByRole("tab", { name: "Terceira", selected: true })).toBeDefined();
    rerender(<StageSubTabs items={allEnabled} flowId="two" label="Seções da etapa" />);
    expect(screen.getByRole("tab", { name: "Segunda", selected: true })).toBeDefined();
  });

  it("does not select a disabled sub-tab indicated by the flow", () => {
    render(<StageSubTabs items={ITEMS} flowId="two" label="Seções da etapa" />);
    expect(screen.getByRole("tab", { name: "Primeira", selected: true })).toBeDefined();
    expect(screen.getByRole("tab", { name: "Segunda" }).hasAttribute("disabled")).toBe(true);
  });
});
