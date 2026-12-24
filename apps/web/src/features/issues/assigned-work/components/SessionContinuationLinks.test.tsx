import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SessionContinuationLinks } from "./SessionContinuationLinks";

const PREVIOUS = "00000000-0000-4000-8000-0000000000e1";
const SUCCESSOR = "00000000-0000-4000-8000-0000000000e2";

describe("V-11e session continuation links", () => {
  it("links a successor back to the session it continues", async () => {
    const onOpen = vi.fn();
    render(<SessionContinuationLinks continuation={{ previousSessionId: PREVIOUS, successorSessionId: null }} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("link", { name: "Continuação de uma sessão anterior" }));
    expect(onOpen).toHaveBeenCalledWith(PREVIOUS);
    expect(screen.queryByRole("link", { name: "Continua em uma sessão nova" })).toBeNull();
  });

  it("links the old session to the one that continues it", async () => {
    const onOpen = vi.fn();
    render(<SessionContinuationLinks continuation={{ previousSessionId: null, successorSessionId: SUCCESSOR }} onOpen={onOpen} />);
    await userEvent.click(screen.getByRole("link", { name: "Continua em uma sessão nova" }));
    expect(onOpen).toHaveBeenCalledWith(SUCCESSOR);
    expect(screen.queryByRole("link", { name: "Continuação de uma sessão anterior" })).toBeNull();
  });

  it("shows nothing for a session outside a continuation chain", () => {
    const { container } = render(<SessionContinuationLinks continuation={{ previousSessionId: null, successorSessionId: null }} onOpen={vi.fn()} />);
    expect(container.textContent).toBe("");
  });
});
