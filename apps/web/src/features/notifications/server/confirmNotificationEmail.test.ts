import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { NOTIFICATION_TOKEN, settingsOf, trpcFailure } from "@/test/notifications";
import { confirmNotificationEmail } from "./confirmNotificationEmail";

const caller = vi.hoisted(() => ({ notifications: { settings: { confirm: vi.fn() } } }));
const session = vi.hoisted(() => ({ current: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/trpc/server", () => ({ getServerCaller: async () => caller }));
vi.mock("@/lib/auth/session", () => ({ getAuthSession: session.current }));

const CONFIRM_RETURN = `/login?erro=confirmacao_email&next=${encodeURIComponent(`/settings/notifications/confirm?token=${NOTIFICATION_TOKEN}`)}`;

describe("V-13g confirmation link", () => {
  it("sends a visitor without a session to sign-in and back to the same link, without confirming", async () => {
    session.current.mockResolvedValue(null);
    await expect(confirmNotificationEmail(NOTIFICATION_TOKEN)).rejects.toThrow("NEXT_REDIRECT");
    expect(redirect).toHaveBeenCalledWith(CONFIRM_RETURN);
    expect(caller.notifications.settings.confirm).not.toHaveBeenCalled();
  });

  it("confirms with the signed-in account and reports the confirmed address", async () => {
    session.current.mockResolvedValue({ user: { id: "u1" } });
    caller.notifications.settings.confirm.mockResolvedValue(settingsOf({ state: "confirmed", email: "ana@exemplo.com" }));
    expect(await confirmNotificationEmail(NOTIFICATION_TOKEN)).toEqual({ kind: "confirmed", email: "ana@exemplo.com" });
    expect(caller.notifications.settings.confirm).toHaveBeenCalledWith({ token: NOTIFICATION_TOKEN });
  });

  it("reports an invalid or expired link without changing anything else", async () => {
    session.current.mockResolvedValue({ user: { id: "u1" } });
    caller.notifications.settings.confirm.mockRejectedValue(trpcFailure("invalid_link"));
    expect(await confirmNotificationEmail(NOTIFICATION_TOKEN)).toEqual({ kind: "invalid" });
  });

  it("treats a malformed token as invalid without calling the server", async () => {
    session.current.mockResolvedValue({ user: { id: "u1" } });
    expect(await confirmNotificationEmail("../x")).toEqual({ kind: "invalid" });
    expect(caller.notifications.settings.confirm).not.toHaveBeenCalled();
  });
});
