import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { MapInspector } from "./MapInspector";

const byItem = vi.mocked(trpc.mapLinks.byItem.query);
const map = mapFixture({ entities: [entityFixture("bank", { name: "Banco", type: "database", state: "identified" })] });
const PROGRESS = { route: null, stage: "execution" as const, stageState: "current" as const, tasks: null, session: null, review: null };

function issue(number: number, patch: Record<string, unknown> = {}) {
  return { id: `l${number}`, taskId: `t${number}`, issueNumber: number, title: `Issue ${number}`, url: "", operation: "change", intent: "", progress: PROGRESS, operatorName: "Ana", createdAt: "2026-12-30T12:00:00.000Z", ...patch };
}

const inspect = () => render(<MapInspector projectId="p1" map={map} selected={{ kind: "entity", id: "bank" }} onSelect={() => {}} />);
const issues = () => within(screen.getByRole("region", { name: "Issues" }));

describe("item issues", () => {
  beforeEach(() => {
    vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
  });

  it("V-11g says that no issue is linked to the item", async () => {
    inspect();
    expect(await issues().findByText("Nenhuma issue ligada a este item")).toBeTruthy();
    expect(byItem.mock.calls[0][0]).toEqual({ projectId: "p1", kind: "entity", itemId: "bank", cursor: undefined });
  });

  it("V-11h lists number, title, operation, progress and the work link, and appends the next page", async () => {
    byItem.mockResolvedValueOnce({ items: [issue(12)], nextCursor: "next" } as never);
    byItem.mockResolvedValueOnce({ items: [issue(7, { operation: "investigate", operatorName: null })], nextCursor: null } as never);
    inspect();
    const link = await issues().findByRole("link", { name: "#12 Issue 12" });
    expect(link.getAttribute("href")).toBe("/projects/p1/work/t12");
    expect(link.closest("li")!.textContent).toContain("Alterar · Execução · Em andamentoAna");
    await userEvent.click(issues().getByRole("button", { name: "Ver mais" }));
    expect((await issues().findByRole("link", { name: "#7 Issue 7" })).closest("li")!.textContent).toContain("Investigar · Execução · Em andamentoSem responsável");
    expect(issues().getAllByRole("listitem")).toHaveLength(2);
    expect(byItem.mock.calls[1][0]).toMatchObject({ cursor: "next" });
    expect(issues().queryByRole("button", { name: "Ver mais" })).toBeNull();
  });

  it("V-11i offers to retry when the list fails and keeps the item details", async () => {
    byItem.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    inspect();
    expect((await issues().findByRole("alert")).textContent).toContain("Não foi possível carregar as issues.");
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Banco");
    byItem.mockResolvedValueOnce({ items: [issue(12)], nextCursor: null } as never);
    await userEvent.click(issues().getByRole("button", { name: "Tentar de novo" }));
    expect(await issues().findByRole("link", { name: "#12 Issue 12" })).toBeTruthy();
    expect(issues().queryByRole("alert")).toBeNull();
  });
});
