import { describe, expect, it } from "vitest";
import { installBrowser, latestOf, nextPoll, OLD_ITEM, openTab, summaryOf, unreadCount } from "./notificationAlertsTestDoubles";

const BADGE_TITLE = "(1) Nova notificação";

async function openSeededTab(latest = OLD_ITEM) {
  unreadCount.mockResolvedValue(summaryOf(latest));
  return openTab();
}

describe("V-06 alerting about a new item", () => {
  it("V-06a only records the mark on the first load", async () => {
    const { notifications, sounds } = installBrowser();
    await openSeededTab(latestOf());
    await nextPoll();
    expect(localStorage.getItem("flow-dev:notifications:alerted-at:user-1")).toBe("2026-12-10T12:00:00.000Z");
    expect([sounds(), notifications.length, document.title]).toEqual([0, 0, "Flow Dev"]);
  });

  it("V-06b rings, highlights and notifies an unfocused tab", async () => {
    const { notifications, sounds } = installBrowser();
    await openSeededTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf()));
    await nextPoll();
    expect(sounds()).toBe(1);
    expect(document.title).toBe(BADGE_TITLE);
    expect(document.querySelector("link[rel=icon]")?.getAttribute("href")).toMatch(/^data:image\/svg\+xml,/);
    expect(notifications.map(({ title, options }) => ({ title, options }))).toEqual([{ title: "Flow Dev · #41 Exportar relatório", options: { body: "o agente fez uma pergunta", tag: "item-new" } }]);
  });

  it("V-06c only rings when the tab is focused", async () => {
    const { notifications, sounds } = installBrowser({ focused: true });
    await openSeededTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf()));
    await nextPoll();
    expect([sounds(), notifications.length, document.title]).toEqual([1, 0, "Flow Dev"]);
    expect(document.querySelector("link[rel=icon]")).toBeNull();
  });

  it("V-06d raises a single alert for several new items, naming the newest", async () => {
    const { notifications, sounds } = installBrowser();
    await openSeededTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf({ issueNumber: 52, issueTitle: "Mais novo" }), 3));
    await nextPoll();
    expect([sounds(), notifications.length]).toEqual([1, 1]);
    expect(notifications[0]!.title).toBe("Flow Dev · #52 Mais novo");
    expect(document.title).toBe("(3) Nova notificação");
  });

  it("alerts the first item that arrives on a browser that had none", async () => {
    const { sounds } = installBrowser();
    unreadCount.mockResolvedValue(summaryOf(null, 0));
    await openTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf()));
    await nextPoll();
    expect(sounds()).toBe(1);
  });
});
