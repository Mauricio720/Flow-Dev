import { describe, expect, it } from "vitest";
import { installBrowser, latestOf, nextPoll, OLD_ITEM, openTab, settle, summaryOf, unreadCount } from "./notificationAlertsTestDoubles";

describe("V-08a two tabs of the same browser", () => {
  it("rings and notifies once while both tabs get highlighted", async () => {
    const { notifications, sounds } = installBrowser();
    unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
    const first = await openTab();
    await openTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf()));
    await nextPoll();
    expect([sounds(), notifications.length]).toEqual([1, 1]);
    first.unmount();
    const titles: string[] = [];
    for (let second = 0; second < 2; second += 1) {
      await settle(1_000);
      titles.push(document.title);
    }
    expect(titles).toContain("(1) Nova notificação");
  });
});
