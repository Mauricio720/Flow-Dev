import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NotificationAlertsSection } from "./NotificationAlertsSection";

const BOTH_ON = { sound: true, highlight: true };
const ALLOW = { name: "Permitir notificações do navegador" };

function stubPermission(initial: NotificationPermission, answer: NotificationPermission = initial) {
  const requestPermission = vi.fn(async () => {
    FakeNotification.permission = answer;
    return answer;
  });
  const FakeNotification = { permission: initial, requestPermission };
  vi.stubGlobal("Notification", FakeNotification);
  return requestPermission;
}

function renderSection(appEnabled = true) {
  render(<NotificationAlertsSection alerts={BOTH_ON} appEnabled={appEnabled} busy={false} message={null} onChange={vi.fn()} />);
  return () => ["Tocar som", "Destacar a aba"].map((name) => screen.getByRole("switch", { name }) as HTMLInputElement);
}

describe("V-10 the browser alerts section", () => {
  it("V-10a shows both switches on and enabled", () => {
    stubPermission("default");
    const switches = renderSection();
    expect(screen.getByRole("heading", { name: "Alertas no navegador" })).toBeDefined();
    expect(switches().map(({ checked, disabled }) => [checked, disabled])).toEqual([[true, false], [true, false]]);
  });

  it("V-10b asks for the permission and shows it was granted", async () => {
    const requestPermission = stubPermission("default", "granted");
    renderSection();
    await userEvent.setup().click(screen.getByRole("button", ALLOW));
    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Notificações do navegador permitidas")).toBeDefined();
    expect(screen.queryByRole("button", ALLOW)).toBeNull();
  });

  it("V-10c explains a blocked permission without offering the button", () => {
    stubPermission("denied");
    renderSection();
    expect(screen.getByText("O navegador bloqueou as notificações deste site. Libere nas configurações do navegador.")).toBeDefined();
    expect(screen.queryByRole("button", ALLOW)).toBeNull();
  });

  it.each([["there is no Notification", () => vi.stubGlobal("Notification", undefined)], ["the context is not secure", () => { stubPermission("default"); vi.stubGlobal("isSecureContext", false); }]])("V-10d says the browser has no system notifications when %s", (_label, arrange) => {
    arrange();
    renderSection();
    expect(screen.getByText("Este navegador não mostra notificações do sistema")).toBeDefined();
    expect(screen.queryByRole("button", ALLOW)).toBeNull();
  });

  it("V-10e disables the switches and gives the reason with the app column off", () => {
    stubPermission("granted");
    const switches = renderSection(false);
    expect(switches().map(({ disabled }) => disabled)).toEqual([true, true]);
    expect(screen.getByText("Ligue a coluna App para receber alertas")).toBeDefined();
  });
});
