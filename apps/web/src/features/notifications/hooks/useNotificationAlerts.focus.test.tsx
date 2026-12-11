import { useRouter } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { installBrowser, latestOf, nextPoll, OLD_ITEM, openTab, settle, summaryOf, unreadCount } from "./notificationAlertsTestDoubles";

const BADGE_TITLE = "(1) Nova notificação";

const markRead = vi.mocked(trpc.notifications.inbox.markRead.mutate);
const iconLink = () => document.querySelector("link[rel=icon]");

async function openHighlightedTab() {
  unreadCount.mockResolvedValue(summaryOf(OLD_ITEM));
  await openTab();
  unreadCount.mockResolvedValue(summaryOf(latestOf()));
  await nextPoll();
  expect(document.title).toBe(BADGE_TITLE);
}

async function dispatch(target: EventTarget, name: string) {
  target.dispatchEvent(new Event(name));
  await settle(3_000);
}

describe("V-07 leaving the highlight", () => {
  it.each([["focus", window], ["visibilitychange", document]])("V-07a restores the title and favicon on %s", async (name, target) => {
    installBrowser();
    await openHighlightedTab();
    await dispatch(target, name);
    expect(document.title).toBe("Flow Dev");
    expect(iconLink()).toBeNull();
  });

  it("V-07b opens the work when the native notification is clicked", async () => {
    const { notifications } = installBrowser();
    const focus = vi.spyOn(window, "focus").mockImplementation(() => {});
    markRead.mockResolvedValue({ count: 1 });
    await openHighlightedTab();
    notifications[0]!.onclick!();
    await settle();
    expect(focus).toHaveBeenCalled();
    expect(markRead).toHaveBeenCalledWith({ id: "item-new" });
    expect(useRouter().push).toHaveBeenCalledWith("/projects/p1/work/t1");
    expect(notifications[0]!.close).toHaveBeenCalled();
  });

  it("V-07c keeps the active highlight when it is switched off, but starts no new one", async () => {
    const { notifications } = installBrowser();
    await openHighlightedTab();
    unreadCount.mockResolvedValue(summaryOf(latestOf(), 1, { highlight: false }));
    await settle(14_000);
    expect(iconLink()).not.toBeNull();
    await dispatch(window, "focus");
    const next = latestOf({ id: "item-next", createdAt: "2026-12-10T13:00:00.000Z" });
    unreadCount.mockResolvedValue(summaryOf(next, 1, { highlight: false }));
    await nextPoll();
    expect([document.title, iconLink(), notifications.length]).toEqual(["Flow Dev", null, 1]);
  });
});
