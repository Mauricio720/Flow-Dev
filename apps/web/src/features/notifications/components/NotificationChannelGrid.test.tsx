import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectedTelegram, settingsOf } from "@/test/notifications";
import { NotificationsPage } from "./NotificationsPage";

const updateChannel = vi.mocked(trpc.notifications.settings.updateChannel.mutate);
const GROUPS = ["Esperando você", "Etapa concluída", "Falhas"];
const cell = (name: string) => screen.getByRole("switch", { name }) as HTMLInputElement;
const column = (channel: string) => GROUPS.map((group) => cell(`${channel}, ${group}`));

describe("V-12e the channel grid", () => {
  it("has the three channel columns, the three groups and a general switch per column", () => {
    render(<NotificationsPage initial={connectedTelegram()} />);
    expect(screen.getAllByRole("columnheader").map((header) => header.textContent)).toEqual(["Aviso", "E-mail", "App", "Telegram"]);
    expect(screen.getAllByRole("rowheader").map((header) => header.textContent)).toEqual(["Receber avisos", ...GROUPS]);
    expect(within(screen.getByRole("region", { name: "Quais avisos receber" })).getAllByRole("switch")).toHaveLength(12);
    expect(cell("Telegram, Etapa concluída").disabled).toBe(false);
  });

  it("disables the columns without a confirmed address or a connected Telegram and says why", () => {
    render(<NotificationsPage initial={settingsOf()} />);
    expect(screen.getByRole("columnheader", { name: /E-mail/ }).textContent).toBe("E-mailConfirme seu e-mail");
    expect(screen.getByRole("columnheader", { name: /Telegram/ }).textContent).toBe("TelegramConecte o Telegram");
    expect([...column("E-mail"), ...column("Telegram"), cell("Telegram, Receber avisos")].every((input) => input.disabled)).toBe(true);
    expect(column("App").map((input) => input.disabled)).toEqual([false, false, false]);
    expect(column("Telegram").map((input) => input.checked)).toEqual([true, true, true]);
  });

  it("disables the three cells when the general switch of the column is off", async () => {
    const initial = connectedTelegram();
    updateChannel.mockResolvedValue(connectedTelegram({ enabled: false }));
    render(<NotificationsPage initial={initial} />);
    await userEvent.setup().click(cell("Telegram, Receber avisos"));
    expect(updateChannel).toHaveBeenCalledWith({ channel: "telegram", enabled: false });
    expect(column("Telegram").map((input) => input.disabled)).toEqual([true, true, true]);
    expect(column("App").map((input) => input.disabled)).toEqual([false, false, false]);
  });

  it("saves a cell with its channel and group", async () => {
    updateChannel.mockResolvedValue(connectedTelegram({ groups: { waiting: true, completed: false, failures: true } }));
    render(<NotificationsPage initial={connectedTelegram()} />);
    await userEvent.setup().click(cell("Telegram, Etapa concluída"));
    expect(updateChannel).toHaveBeenCalledWith({ channel: "telegram", groups: { completed: false } });
    expect(cell("Telegram, Etapa concluída").checked).toBe(false);
    expect(cell("E-mail, Etapa concluída").checked).toBe(true);
  });
});
