import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { T } from "@/test/tasks";
import { useAccountFailover } from "../hooks/useAccountFailover";
import type { AccountFailover } from "../workAccountsContract";
import { AccountFailoverSwitch } from "./AccountFailoverSwitch";

const getFailover = vi.mocked(trpc.tasks.workAccounts.getFailover.query);
const setFailover = vi.mocked(trpc.tasks.workAccounts.setFailover.mutate);
const LABEL = "Trocar de conta sozinho ao atingir o limite";
const OFF: AccountFailover = { enabled: false, version: 0, canEdit: true };
const ON: AccountFailover = { enabled: true, version: 1, canEdit: true };

function Harness() {
  const failover = useAccountFailover(T);
  return <AccountFailoverSwitch taskId={T} failover={failover} />;
}

beforeEach(() => {
  getFailover.mockReset();
  setFailover.mockReset();
});

describe("V-11b account failover switch for the operator", () => {
  it("shows the switch off for a new work and turns it on by click with the read version", async () => {
    getFailover.mockResolvedValueOnce(OFF).mockResolvedValueOnce(ON);
    setFailover.mockResolvedValue(ON as never);
    render(<Harness />);
    const toggle = await screen.findByRole("switch", { name: LABEL });
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    expect(screen.getByText("Desligada")).toBeDefined();
    await userEvent.click(toggle);
    expect(setFailover).toHaveBeenCalledWith({ taskId: T, enabled: true, version: 0 });
    await waitFor(() => expect(screen.getByRole("switch", { name: LABEL }).getAttribute("aria-checked")).toBe("true"));
    expect(screen.getByText("Ligada")).toBeDefined();
  });

  it("turns it off from the keyboard with the space bar", async () => {
    getFailover.mockResolvedValueOnce(ON).mockResolvedValueOnce(OFF);
    setFailover.mockResolvedValue(OFF as never);
    render(<Harness />);
    const toggle = await screen.findByRole("switch", { name: LABEL });
    toggle.focus();
    await userEvent.keyboard(" ");
    expect(setFailover).toHaveBeenCalledWith({ taskId: T, enabled: false, version: 1 });
  });
});

describe("V-11c account failover switch for a reader", () => {
  it("shows the state in text and disables the switch", async () => {
    getFailover.mockResolvedValue({ enabled: true, version: 1, canEdit: false });
    render(<Harness />);
    const toggle = await screen.findByRole("switch", { name: LABEL });
    expect((toggle as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByText("Ligada")).toBeDefined();
  });
});

describe("V-11d version conflict", () => {
  it("rereads and shows the current state with a notice", async () => {
    getFailover.mockResolvedValueOnce(OFF).mockResolvedValueOnce({ enabled: true, version: 2, canEdit: true });
    setFailover.mockRejectedValue({ data: { code: "CONFLICT" }, message: "stale" });
    render(<Harness />);
    await userEvent.click(await screen.findByRole("switch", { name: LABEL }));
    expect((await screen.findByRole("alert")).textContent).toBe("O interruptor mudou em outro lugar; mostramos o estado atual.");
    expect(screen.getByRole("switch", { name: LABEL }).getAttribute("aria-checked")).toBe("true");
    expect(getFailover).toHaveBeenCalledTimes(2);
  });
});
