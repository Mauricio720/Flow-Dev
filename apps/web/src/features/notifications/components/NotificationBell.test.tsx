import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRouter } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { inboxItemOf, unreadSummaryOf } from "@/test/notifications";
import { inboxBellLabel } from "../notificationsCopy";
import { trpc } from "@/lib/trpc/client";
import { NotificationBell } from "./NotificationBell";

const unreadCount = vi.mocked(trpc.notifications.inbox.unreadCount.query);
const list = vi.mocked(trpc.notifications.inbox.list.query);
const markRead = vi.mocked(trpc.notifications.inbox.markRead.mutate);
const markAllRead = vi.mocked(trpc.notifications.inbox.markAllRead.mutate);

async function renderBell(count: number) {
  unreadCount.mockResolvedValue(unreadSummaryOf(count));
  render(<NotificationBell />);
  return screen.findByRole("button", { name: inboxBellLabel(count) });
}

describe("V-05i the bell counter", () => {
  it("labels the button with the number and shows it", async () => {
    const bell = await renderBell(3);
    expect(bell.getAttribute("aria-label")).toBe("Notificações, 3 não lidas");
    expect(bell.textContent).toBe("3");
  });

  it("caps the visible number at 9+", async () => {
    expect((await renderBell(12)).textContent).toBe("9+");
  });

  it("asks again every 15 seconds", async () => {
    vi.useFakeTimers();
    unreadCount.mockResolvedValueOnce(unreadSummaryOf(0)).mockResolvedValue(unreadSummaryOf(2));
    render(<NotificationBell />);
    await act(async () => { await vi.advanceTimersByTimeAsync(14_999); });
    expect(unreadCount).toHaveBeenCalledTimes(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(unreadCount).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: "Notificações, 2 não lidas" }).textContent).toBe("2");
  });
});

describe("V-05j the empty panel and the keyboard", () => {
  it("opens from the keyboard with the empty note and closes with Esc returning the focus", async () => {
    list.mockResolvedValue({ items: [], nextCursor: null });
    const bell = await renderBell(0);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(bell);
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Nada por aqui. Avisaremos quando um trabalho precisar de você.")).toBeDefined();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(bell);
  });
});

describe("V-05k the items", () => {
  it("shows the subject, project and moment, then marks as read and opens the work", async () => {
    list.mockResolvedValue({ items: [inboxItemOf()], nextCursor: null });
    markRead.mockResolvedValue({ count: 1 });
    const user = userEvent.setup();
    await user.click(await renderBell(1));
    const item = await screen.findByRole("button", { name: /#41 Exportar relatório: o agente fez uma pergunta/ });
    expect(item.textContent).toContain("Alpha");
    expect(item.textContent).toContain("agora");
    expect(item.textContent).not.toContain("Resolvido");
    unreadCount.mockResolvedValue(unreadSummaryOf(0));
    await user.click(item);
    expect(markRead).toHaveBeenCalledWith({ id: "item-1" });
    expect(useRouter().push).toHaveBeenCalledWith("/projects/p1/work/t1");
    expect(await screen.findByRole("button", { name: "Notificações, 0 não lidas" })).toBeDefined();
  });

  it("marks everything as read and shows resolved items", async () => {
    list.mockResolvedValue({ items: [inboxItemOf({ resolvedAt: new Date().toISOString() })], nextCursor: null });
    markAllRead.mockResolvedValue({ count: 3 });
    const user = userEvent.setup();
    await user.click(await renderBell(3));
    expect((await screen.findByRole("button", { name: /#41/ })).textContent).toContain("Resolvido");
    await user.click(screen.getByRole("button", { name: "Marcar todas como lidas" }));
    expect(markAllRead).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Notificações, 0 não lidas", hidden: true })).toBeDefined();
    expect(screen.getByRole("button", { name: /#41/ }).textContent).not.toContain("Não lida");
  });

  it("loads the next page after the ones already shown", async () => {
    list.mockResolvedValueOnce({ items: [inboxItemOf()], nextCursor: "next" }).mockResolvedValue({ items: [inboxItemOf({ id: "item-2", issueNumber: 42 })], nextCursor: null });
    const user = userEvent.setup();
    await user.click(await renderBell(2));
    await user.click(await screen.findByRole("button", { name: "Carregar mais" }));
    expect(list).toHaveBeenLastCalledWith({ cursor: "next" });
    expect(await screen.findByRole("button", { name: /#42/ })).toBeDefined();
    expect(screen.getByRole("button", { name: /#41/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Carregar mais" })).toBeNull();
  });
});
