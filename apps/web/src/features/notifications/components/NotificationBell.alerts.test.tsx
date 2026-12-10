import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { installBrowser, latestOf, nextPoll, OLD_ITEM, settle, summaryOf, unreadCount } from "../hooks/notificationAlertsTestDoubles";
import { NotificationBell } from "./NotificationBell";

async function renderSeededBell() {
  unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
  render(<NotificationBell />);
  await settle();
}

describe("V-07d the bell and the browser alerts", () => {
  it("raises the counter and alerts about the new item", async () => {
    const { notifications, sounds } = installBrowser();
    await renderSeededBell();
    unreadCount.mockResolvedValue(summaryOf(latestOf(), 2));
    await nextPoll();
    expect(screen.getByRole("button", { name: "Notificações, 2 não lidas" })).toBeDefined();
    expect([sounds(), notifications.map((shown) => shown.title)]).toEqual([1, ["Flow Dev · #41 Exportar relatório"]]);
    expect(document.title).toBe("(2) Nova notificação");
  });

  it("follows the preferences that come with the counter", async () => {
    const { notifications, sounds } = installBrowser();
    await renderSeededBell();
    unreadCount.mockResolvedValue(summaryOf(latestOf(), 2, { sound: false, highlight: false }));
    await nextPoll();
    expect([sounds(), notifications.length, document.title]).toEqual([0, 0, "Flow Dev"]);
  });

  it("keeps asking while the tab is hidden", async () => {
    installBrowser();
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    await renderSeededBell();
    await nextPoll();
    expect(unreadCount).toHaveBeenCalledTimes(2);
  });
});
