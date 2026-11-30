import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { NOTIFICATION_TOKEN, trpcFailure } from "@/test/notifications";
import { NotificationUnsubscribe } from "./NotificationUnsubscribe";

const unsubscribe = vi.mocked(trpc.notifications.unsubscribe.mutate);

describe("V-13h unsubscribe link", () => {
  it("does not unsubscribe on opening, only when the person confirms", async () => {
    unsubscribe.mockResolvedValue({ done: true });
    render(<NotificationUnsubscribe token={NOTIFICATION_TOKEN} />);
    expect(unsubscribe).not.toHaveBeenCalled();
    expect(screen.queryByText("Notificações desativadas")).toBeNull();
    await userEvent.setup().click(screen.getByRole("button", { name: "Desativar estes e-mails" }));
    expect(unsubscribe).toHaveBeenCalledWith({ token: NOTIFICATION_TOKEN });
    expect(await screen.findByText("Notificações desativadas")).toBeDefined();
    expect(screen.getByText("Nenhum e-mail de notificação será enviado. Você pode reativá-los nas preferências.")).toBeDefined();
    expect(screen.getByRole("link", { name: "Ir para Notificações" }).getAttribute("href")).toBe("/settings/notifications");
  });
});

describe("V-13i unsubscribe link that is not valid", () => {
  it("shows the invalid link message without asking for sign-in", async () => {
    unsubscribe.mockRejectedValue(trpcFailure("invalid_link"));
    render(<NotificationUnsubscribe token={NOTIFICATION_TOKEN} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Desativar estes e-mails" }));
    expect(await screen.findByText("Este link expirou ou não é válido")).toBeDefined();
    expect(screen.queryByRole("button", { name: "Desativar estes e-mails" })).toBeNull();
  });

  it("shows the invalid link message when the address has no token", () => {
    render(<NotificationUnsubscribe token={null} />);
    expect(screen.getByText("Este link expirou ou não é válido")).toBeDefined();
    expect(unsubscribe).not.toHaveBeenCalled();
  });
});
