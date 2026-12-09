import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { reviewOf } from "@/test/review";
import { OPUS_MAX } from "@/test/terminal";
import { ReviewStartForm } from "./ReviewStartForm";

const SONNET_LOW = { agent: "claude", model: "sonnet", effort: "low" } as const;

describe("ReviewStartForm availability", () => {
  it("V-11e shows the unavailability on the row of the refused type", async () => {
    const message = "O catálogo do Codex ainda não foi publicado. (test)";
    const onStart = vi.fn().mockResolvedValue({ kind: "failed", message, type: "test" });
    render(<ReviewStartForm view={reviewOf(null, { defaults: { reviewer: OPUS_MAX, fixes: { default: OPUS_MAX, byType: [{ type: "test", choice: SONNET_LOW }] } } })} onStart={onStart} />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    const row = await screen.findByRole("group", { name: "test" });
    expect(within(row).getByRole("alert").textContent).toBe(message);
    expect(screen.getAllByRole("alert")).toHaveLength(1);
  });
});
