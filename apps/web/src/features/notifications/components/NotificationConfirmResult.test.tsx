import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { settingsOf } from "@/test/notifications";
import { NotificationConfirmResult } from "./NotificationConfirmResult";

const resend = vi.mocked(trpc.notifications.settings.resendConfirmation.mutate);

describe("V-13g confirmation result", () => {
  it("shows the confirmed address", () => {
    render(<NotificationConfirmResult valid confirmedEmail="ana@exemplo.com" />);
    expect(screen.getByRole("status").textContent).toBe("E-mail confirmado");
    expect(screen.getByText("Os e-mails serão enviados para ana@exemplo.com.")).toBeDefined();
  });

  it("offers a new link when the link is no longer valid", async () => {
    resend.mockResolvedValue(settingsOf({ state: "pending", pendingEmail: "ana@exemplo.com" }));
    render(<NotificationConfirmResult valid={false} confirmedEmail={null} />);
    expect(screen.getByText("Este link expirou ou não é válido")).toBeDefined();
    await userEvent.setup().click(screen.getByRole("button", { name: "Enviar novo link" }));
    expect(resend).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Enviamos um link de confirmação para ana@exemplo.com")).toBeDefined();
  });

});
