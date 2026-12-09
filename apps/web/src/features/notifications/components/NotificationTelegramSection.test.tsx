import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectedTelegram, settingsOf, trpcFailure } from "@/test/notifications";
import { NotificationsPage } from "./NotificationsPage";

const createLink = vi.mocked(trpc.notifications.telegram.createLink.mutate);
const unlink = vi.mocked(trpc.notifications.telegram.unlink.mutate);
const get = vi.mocked(trpc.notifications.settings.get.query);
const URL = "https://t.me/flow_bot?start=abc";
const CONNECT = { name: "Conectar Telegram" };

describe("V-12d the server has no Telegram bot", () => {
  it("shows the notice and hides the connect button", () => {
    render(<NotificationsPage initial={settingsOf({ telegram: { configured: false, linked: false, displayName: null } })} />);
    expect(screen.getByText("O Telegram não está configurado neste servidor")).toBeDefined();
    expect(screen.queryByRole("button", CONNECT)).toBeNull();
  });
});

describe("V-12f the Telegram delivery failure", () => {
  it("shows the failure date like the e-mail warning", () => {
    const failure = new Date(2026, 11, 8, 10, 0).toISOString();
    render(<NotificationsPage initial={connectedTelegram({ lastFailureAt: failure })} />);
    expect(screen.getByText("A última mensagem do Telegram não foi entregue em 08/12/2026 10:00")).toBeDefined();
  });
});

describe("US-02 connecting and disconnecting", () => {
  it("shows the link with its validity and then who is connected without reloading", async () => {
    vi.useFakeTimers();
    createLink.mockResolvedValue({ url: URL, expiresAt: new Date(Date.now() + 15 * 60_000).toISOString() });
    get.mockResolvedValue(connectedTelegram());
    render(<NotificationsPage initial={settingsOf()} />);
    await act(async () => { fireEvent.click(screen.getByRole("button", CONNECT)); });
    const link = screen.getByRole("link", { name: URL });
    expect([link.getAttribute("href"), link.getAttribute("target")]).toEqual([URL, "_blank"]);
    expect(screen.getByText(/^O link vale por 15 min, até \d{2}:\d{2}\./)).toBeDefined();
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000); });
    expect(screen.getByText("Conectado como @ana")).toBeDefined();
    expect(screen.queryByRole("link", { name: URL })).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("disconnects and offers to connect again", async () => {
    unlink.mockResolvedValue(settingsOf());
    render(<NotificationsPage initial={connectedTelegram()} />);
    await userEvent.setup().click(screen.getByRole("button", { name: "Desconectar" }));
    expect(unlink).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", CONNECT)).toBeDefined();
    expect(screen.queryByText("Conectado como @ana")).toBeNull();
  });

  it("announces a link refused by the server next to the Telegram section", async () => {
    createLink.mockRejectedValue(trpcFailure("telegram_not_configured", "PRECONDITION_FAILED"));
    render(<NotificationsPage initial={settingsOf()} />);
    await userEvent.setup().click(screen.getByRole("button", CONNECT));
    expect((await screen.findByRole("alert")).textContent).toBe("O Telegram não está configurado neste servidor");
    expect(screen.getByLabelText("E-mail para notificações").getAttribute("aria-invalid")).toBeNull();
  });
});
