import { describe, expect, it, vi } from "vitest";
import { authClient } from "@/lib/auth/client";
import { trpcFailure } from "@/test/notifications";
import { installBrowser, latestOf, nextPoll, OLD_ITEM, openTab, summaryOf, unreadCount } from "./notificationAlertsTestDoubles";

const BADGE_TITLE = "(1) Nova notificação";

async function receive(summary: ReturnType<typeof summaryOf>) {
  unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
  const tab = await openTab();
  unreadCount.mockResolvedValue(summary);
  await nextPoll();
  return tab;
}

describe("V-06 what does not alert", () => {
  it("V-06e rings and highlights without a native notification when denied", async () => {
    const { notifications, sounds } = installBrowser({ permission: "denied" });
    await receive(summaryOf(latestOf()));
    expect([sounds(), notifications.length, document.title]).toEqual([1, 0, BADGE_TITLE]);
  });

  it("V-06f stays quiet with the sound switch off", async () => {
    const { notifications, sounds } = installBrowser();
    await receive(summaryOf(latestOf(), 1, { sound: false }));
    expect([sounds(), notifications.length, document.title]).toEqual([0, 1, BADGE_TITLE]);
  });

  it.each([["the app column off", summaryOf(latestOf(), 1, { appEnabled: false })], ["no unread item", summaryOf(null, 0)]])("V-06f does nothing with %s", async (_label, summary) => {
    const { notifications, sounds } = installBrowser();
    await receive(summary);
    expect([sounds(), notifications.length, document.title]).toEqual([0, 0, "Flow Dev"]);
  });

  it("V-06g ignores a failed request and alerts on the next good one", async () => {
    const { sounds } = installBrowser();
    unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
    await openTab();
    unreadCount.mockRejectedValueOnce(new Error("network")).mockResolvedValue(summaryOf(latestOf()));
    await nextPoll();
    expect([sounds(), localStorage.getItem("flow-dev:notifications:alerted-at:user-1")]).toEqual([0, OLD_ITEM.createdAt]);
    await nextPoll();
    expect(sounds()).toBe(1);
  });

  it("V-06g stays silent once the session expired", async () => {
    const { notifications, sounds } = installBrowser();
    unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
    await openTab();
    unreadCount.mockRejectedValue(trpcFailure("session_required", "UNAUTHORIZED"));
    vi.mocked(authClient.getSession).mockResolvedValue({ data: null } as never);
    await nextPoll();
    expect([sounds(), notifications.length]).toEqual([0, 0]);
  });

  it.each([["already covered by the mark", OLD_ITEM], ["no longer counted", latestOf({ id: "item-older", createdAt: "2026-12-10T10:00:00.000Z" })]])("V-06h does not alert an item %s", async (_label, latest) => {
    const { notifications, sounds } = installBrowser();
    await receive(summaryOf(latest));
    expect([sounds(), notifications.length, document.title]).toEqual([0, 0, "Flow Dev"]);
  });
});
