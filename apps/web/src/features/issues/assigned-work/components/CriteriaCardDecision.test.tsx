import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { APPROVED_AT, APPROVE_CRITERIA, REQUEST_ADJUSTMENT, SEND_ADJUSTMENT, openAdjustment, showCriteriaCard } from "@/test/criteriaCard";

describe("CriteriaCard decisions", () => {
  it.each(["", "   \n  "])("V-12c blocks an adjustment made only of %j and asks what to adjust", async (text) => {
    const { onAdjust } = showCriteriaCard();
    const field = await openAdjustment();
    if (text) await userEvent.type(field, text);
    await userEvent.click(screen.getByRole("button", SEND_ADJUSTMENT));
    expect(onAdjust).not.toHaveBeenCalled();
    expect(screen.getByText("Escreva o que ajustar.")).toBeTruthy();
    expect(field.getAttribute("aria-invalid")).toBe("true");
  });

  it("V-12c blocks an adjustment longer than 2.000 characters", async () => {
    const { onAdjust } = showCriteriaCard();
    await userEvent.click(await openAdjustment());
    await userEvent.paste("a".repeat(2_001));
    expect((screen.getByRole("button", SEND_ADJUSTMENT) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("O ajuste pode ter até 2.000 caracteres.")).toBeTruthy();
    expect(onAdjust).not.toHaveBeenCalled();
  });

  it.each([1, 2_000])("V-12c sends an adjustment of %i characters from the field labelled O que ajustar", async (length) => {
    const { onAdjust } = showCriteriaCard();
    await userEvent.click(await openAdjustment());
    await userEvent.paste("a".repeat(length));
    await userEvent.click(screen.getByRole("button", SEND_ADJUSTMENT));
    expect(onAdjust).toHaveBeenCalledWith("a".repeat(length));
  });

  it("V-12d keeps the visible names and marks the buttons busy while a decision is being sent", async () => {
    const { rerender } = showCriteriaCard();
    await openAdjustment();
    rerender({}, { pending: true });
    for (const name of [APPROVE_CRITERIA, REQUEST_ADJUSTMENT, SEND_ADJUSTMENT]) {
      const button = screen.getByRole("button", name) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
      expect(button.getAttribute("aria-busy")).toBe("true");
    }
  });

  it("V-12d announces the new state in the same polite status region after the decision", () => {
    const { rerender } = showCriteriaCard();
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("");
    rerender({ state: "approved", decidedBy: "Ana", decidedAt: APPROVED_AT }, {});
    expect(screen.getByRole("status")).toBe(status);
    expect(status.textContent).toBe("Aprovados por Ana em 27/11 14:10");
  });

  it("V-12d shows a sending error without losing the content or the adjustment being written", async () => {
    const { rerender } = showCriteriaCard();
    await userEvent.type(await openAdjustment(), "inclua o caso de e-mail inválido");
    rerender({}, { error: "Os critérios mudaram. Confira a versão nova." });
    expect(screen.getByRole("alert").textContent).toBe("Os critérios mudaram. Confira a versão nova.");
    expect(screen.getByText("CA-01: o link expira em 15 minutos.")).toBeTruthy();
    expect((screen.getByLabelText("O que ajustar") as HTMLTextAreaElement).value).toBe("inclua o caso de e-mail inválido");
  });
});
