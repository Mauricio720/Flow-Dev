import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { T } from "@/test/tasks";
import { PERSONAL, WORK, workAccountsOf } from "@/test/workAccounts";
import { WorkAccountsScope } from "./WorkAccountsScope";
import { WorkAccountsSection } from "./WorkAccountsSection";

const get = vi.mocked(trpc.tasks.workAccounts.get.query);

describe("WorkAccountsSection keyboard", () => {
  it("reaches the selector by keyboard", async () => {
    get.mockResolvedValue(workAccountsOf({ options: { claude: [PERSONAL, WORK], codex: [] } }));
    render(<WorkAccountsScope taskId={T} operate><WorkAccountsSection /></WorkAccountsScope>);
    const select = await screen.findByRole("combobox", { name: "Conta do Claude Code" });
    await userEvent.tab();
    expect(document.activeElement).toBe(select);
  });
});
