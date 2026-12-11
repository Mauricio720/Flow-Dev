import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { settingsOf } from "@/test/notifications";
import { NotificationsPage } from "./NotificationsPage";

const updateAlerts = vi.mocked(trpc.notifications.settings.updateAlerts.mutate);
const switchNamed = (name: string) => screen.getByRole("switch", { name }) as HTMLInputElement;

async function turnSoundOff() {
  render(<NotificationsPage initial={settingsOf()} />);
  await userEvent.setup().click(switchNamed("Tocar som"));
}

describe("V-10f saving an alert switch from the page", () => {
  it("sends only the changed preference and keeps it off", async () => {
    updateAlerts.mockResolvedValue({ sound: false, highlight: true });
    await turnSoundOff();
    expect(updateAlerts).toHaveBeenCalledWith({ sound: false });
    expect([switchNamed("Tocar som").checked, switchNamed("Destacar a aba").checked]).toEqual([false, true]);
  });

  it("goes back to the previous state with the standard message when saving fails", async () => {
    updateAlerts.mockRejectedValue(new Error("boom"));
    await turnSoundOff();
    expect((await screen.findByRole("alert")).textContent).toBe("Não foi possível atualizar as notificações. Tente de novo.");
    expect(switchNamed("Tocar som").checked).toBe(true);
  });
});
