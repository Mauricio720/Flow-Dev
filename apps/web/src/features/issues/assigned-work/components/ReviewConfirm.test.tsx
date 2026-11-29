import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { STOP_CONFIRM_LABEL, STOP_CONFIRM_MESSAGE } from "../reviewCopy";
import { ReviewConfirm } from "./ReviewConfirm";

describe("ReviewConfirm", () => {
  it("V-11b puts the focus on the main button and cancels with Escape", async () => {
    const onCancel = vi.fn();
    render(<ReviewConfirm message={STOP_CONFIRM_MESSAGE} confirmLabel={STOP_CONFIRM_LABEL} destructive onConfirm={vi.fn()} onCancel={onCancel} />);
    expect(screen.getByRole("dialog", { name: "As duas sessões do ciclo serão encerradas. O que elas já mudaram no checkout continua lá. Parar a revisão?" })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: STOP_CONFIRM_LABEL }));
    await userEvent.keyboard("{Escape}");
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
  it("V-11b confirms with the keyboard", async () => {
    const onConfirm = vi.fn();
    render(<ReviewConfirm message={STOP_CONFIRM_MESSAGE} confirmLabel={STOP_CONFIRM_LABEL} onConfirm={onConfirm} onCancel={vi.fn()} />);
    await userEvent.keyboard("{Enter}");
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
