import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { AGENTS, OPUS_MAX } from "@/test/terminal";
import type { ReviewerChoice } from "../terminalContract";
import { ReviewerChoiceField } from "./ReviewerChoiceField";

function Harness({ initial = { mode: "same" } as ReviewerChoice, onChange = vi.fn(), disabled = false }) {
  const [value, setValue] = useState(initial);
  return <ReviewerChoiceField agents={AGENTS} value={value} fallback={OPUS_MAX} disabled={disabled} onChange={(next) => { onChange(next); setValue(next); }} />;
}

describe("ReviewerChoiceField", () => {
  it("marks the same model as the default and hides the agent fields", () => {
    render(<Harness />);
    const group = screen.getByRole("group", { name: "Revisão da execução" });
    expect((within(group).getByRole("radio", { name: "Mesmo modelo da execução" }) as HTMLInputElement).checked).toBe(true);
    expect((within(group).getByRole("radio", { name: "Outro modelo" }) as HTMLInputElement).checked).toBe(false);
    expect(within(group).queryByLabelText("Modelo")).toBeNull();
  });

  it("shows agent, model and effort starting from the fallback choice when another model is picked", async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole("radio", { name: "Outro modelo" }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: "other", choice: OPUS_MAX });
    const group = screen.getByRole("group", { name: "Revisão da execução" });
    expect((within(group).getByLabelText("Agente") as HTMLSelectElement).value).toBe("claude");
    expect((within(group).getByLabelText("Modelo") as HTMLSelectElement).value).toBe("opus");
    expect((within(group).getByLabelText("Esforço") as HTMLSelectElement).value).toBe("max");
  });

  it("reports the edited model and goes back to the same model", async () => {
    const onChange = vi.fn();
    render(<Harness initial={{ mode: "other", choice: OPUS_MAX }} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText("Modelo"), "sonnet");
    expect(onChange).toHaveBeenLastCalledWith({ mode: "other", choice: { agent: "claude", model: "sonnet", effort: "max" } });
    await userEvent.click(screen.getByRole("radio", { name: "Mesmo modelo da execução" }));
    expect(onChange).toHaveBeenLastCalledWith({ mode: "same" });
    expect(screen.queryByLabelText("Modelo")).toBeNull();
  });

  it("disables both options while sending", () => {
    render(<Harness disabled />);
    for (const name of ["Mesmo modelo da execução", "Outro modelo"]) expect(screen.getByRole("radio", { name }).matches(":disabled")).toBe(true);
  });
});
