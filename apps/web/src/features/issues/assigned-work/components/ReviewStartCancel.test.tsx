import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { reviewOf } from "@/test/review";
import { ReviewStartForm } from "./ReviewStartForm";

describe("ReviewStartForm cancel", () => {
  it("V-06d offers Cancelar only when the host gives a way out, and cancelling never starts the review", async () => {
    const onStart = vi.fn();
    const onCancel = vi.fn();
    const { unmount } = render(<ReviewStartForm view={reviewOf(null)} onStart={onStart} />);
    expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
    unmount();
    render(<ReviewStartForm view={reviewOf(null)} onStart={onStart} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });
});
