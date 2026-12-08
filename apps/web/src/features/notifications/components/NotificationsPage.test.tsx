import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { settingsOf, trpcFailure } from "@/test/notifications";
import { NotificationsPage } from "./NotificationsPage";

const saveEmail = vi.mocked(trpc.notifications.settings.saveEmail.mutate);
const updateChannel = vi.mocked(trpc.notifications.settings.updateChannel.mutate);
const SWITCH_LABELS = ["E-mail, Receber avisos", "E-mail, Esperando você", "E-mail, Etapa concluída", "E-mail, Falhas"];

describe("V-13d the server has no e-mail delivery configured", () => {
  it("shows the notice and disables the field and the save button", () => {
    render(<NotificationsPage initial={settingsOf({ configured: false })} />);
    expect(screen.getByText("O envio de e-mails não está configurado neste servidor")).toBeDefined();
    expect((screen.getByLabelText("E-mail para notificações") as HTMLInputElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Enviar link de confirmação" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("V-13e states of the page", () => {
  it("shows the form when there is no address", () => {
    render(<NotificationsPage initial={settingsOf()} />);
    expect(screen.getByLabelText("E-mail para notificações")).toBeDefined();
    expect((screen.getByRole("switch", { name: "E-mail, Falhas" }) as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByText("Aguardando confirmação")).toBeNull();
  });

  it("shows the pending address with the resend button while waiting for confirmation", () => {
    render(<NotificationsPage initial={settingsOf({ state: "pending", pendingEmail: "novo@exemplo.com" })} />);
    expect(screen.getByText("Aguardando confirmação")).toBeDefined();
    expect(screen.getByText("Enviamos um link de confirmação para novo@exemplo.com")).toBeDefined();
    expect(screen.getByRole("button", { name: "Enviar novo link" })).toBeDefined();
  });

  it("shows the confirmed address with the four labeled switches", () => {
    render(<NotificationsPage initial={settingsOf({ state: "confirmed", email: "ana@exemplo.com", groups: { waiting: true, completed: false, failures: true } })} />);
    expect(screen.getByText("Os e-mails serão enviados para ana@exemplo.com.")).toBeDefined();
    expect(SWITCH_LABELS.map((label) => (screen.getByRole("switch", { name: label }) as HTMLInputElement).checked)).toEqual([true, true, false, true]);
  });

  it("explains that no messages are sent while the general switch is off and preserves the group choices", () => {
    render(<NotificationsPage initial={settingsOf({ state: "confirmed", email: "ana@exemplo.com", enabled: false, groups: { waiting: true, completed: false, failures: true } })} />);
    expect(screen.getByText("Nenhum e-mail será enviado enquanto as notificações estiverem desligadas.")).toBeDefined();
    expect(screen.queryByText("Os e-mails serão enviados para ana@exemplo.com.")).toBeNull();
    expect(SWITCH_LABELS.map((label) => (screen.getByRole("switch", { name: label }) as HTMLInputElement).checked)).toEqual([false, true, false, true]);
    expect(SWITCH_LABELS.slice(1).map((label) => (screen.getByRole("switch", { name: label }) as HTMLInputElement).disabled)).toEqual([true, true, true]);
  });

  it("saves a switch change and shows the stored value", async () => {
    updateChannel.mockResolvedValue(settingsOf({ state: "confirmed", email: "ana@exemplo.com", groups: { waiting: true, completed: true, failures: false } }));
    render(<NotificationsPage initial={settingsOf({ state: "confirmed", email: "ana@exemplo.com" })} />);
    await userEvent.setup().click(screen.getByRole("switch", { name: "E-mail, Falhas" }));
    expect(updateChannel).toHaveBeenCalledWith({ channel: "email", groups: { failures: false } });
    expect((await screen.findByRole("switch", { name: "E-mail, Falhas" }) as HTMLInputElement).checked).toBe(false);
  });
});

describe("V-13f failure warning and field errors", () => {
  it("shows the last failure date in the local time zone", () => {
    const failure = new Date(2026, 10, 29, 14, 32).toISOString();
    render(<NotificationsPage initial={settingsOf({ state: "confirmed", email: "ana@exemplo.com", lastFailureAt: failure })} />);
    expect(screen.getByText("O último e-mail não foi entregue em 29/11/2026 14:32. Confira se o endereço está correto e tente novamente.")).toBeDefined();
  });

  it("gives a next step after delivery failure without claiming the confirmation link was sent", () => {
    render(<NotificationsPage initial={settingsOf({ state: "pending", pendingEmail: "ana@exemplo.com", lastFailureAt: "2026-11-30T15:59:00.000Z" })} />);
    expect(screen.getByText("O envio do link não foi confirmado. Confira o endereço e peça um novo link.")).toBeDefined();
    expect(screen.queryByText("Enviamos um link de confirmação para ana@exemplo.com")).toBeNull();
  });

  it("announces an invalid address returned by the server", async () => {
    saveEmail.mockRejectedValue(trpcFailure("invalid_email"));
    render(<NotificationsPage initial={settingsOf()} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-mail para notificações"), "ana@");
    await user.click(screen.getByRole("button", { name: "Enviar link de confirmação" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Informe um e-mail válido");
    expect(saveEmail).toHaveBeenCalledWith({ email: "ana@" });
  });

  it("rejects an address over 254 characters before sending a request", async () => {
    render(<NotificationsPage initial={settingsOf()} />);
    const email = `${"a".repeat(243)}@exemplo.com`;
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-mail para notificações"), email);
    await user.click(screen.getByRole("button", { name: "Enviar link de confirmação" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Informe um e-mail válido");
    expect(saveEmail).not.toHaveBeenCalled();
  });

  it("moves focus to the confirmation status after submitting an address", async () => {
    saveEmail.mockResolvedValue(settingsOf({ state: "pending", pendingEmail: "ana@exemplo.com" }));
    render(<NotificationsPage initial={settingsOf()} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-mail para notificações"), "ana@exemplo.com");
    await user.click(screen.getByRole("button", { name: "Enviar link de confirmação" }));
    await screen.findByText("Enviamos um link de confirmação para ana@exemplo.com");
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });

  it("focuses the current email status when returning to settings after confirmation", () => {
    render(<NotificationsPage initial={settingsOf({ state: "confirmed", email: "ana@exemplo.com" })} />);
    expect(document.activeElement).toBe(screen.getByRole("status"));
  });

  it("announces the send limit", async () => {
    saveEmail.mockRejectedValue(trpcFailure("too_many_requests", "TOO_MANY_REQUESTS"));
    render(<NotificationsPage initial={settingsOf()} />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("E-mail para notificações"), "ana@exemplo.com");
    await user.click(screen.getByRole("button", { name: "Enviar link de confirmação" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Muitos envios. Tente de novo em alguns minutos");
  });
});
