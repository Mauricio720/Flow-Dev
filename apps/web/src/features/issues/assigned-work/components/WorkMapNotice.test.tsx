import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { openDetails } from "@/test/operatorStages";
import { serveMap } from "@/test/taskApi";
import { CART_PROJECT, T, publishedDetail } from "@/test/tasks";
import { snapshotOf, viewOf } from "@/test/work";
import { WorkDetail } from "./WorkDetail";

const api = vi.mocked(trpc.mapLinks, true);
const MOMENT = "2026-12-30T12:00:00.000Z";
const LINK = { id: "l1", kind: "entity", itemId: "bank", name: "Banco", type: "database", state: "active", itemState: "identified", levelId: "backend", operation: "investigate", intent: "Ver o cupom", baseRevision: 6, version: 1, createdByUserId: "u1", updatedByUserId: "u1", createdByName: "Bruno", updatedByName: "Bruno", createdAt: MOMENT, updatedAt: MOMENT };

const linksOf = (items: unknown[], patch: Record<string, unknown> = {}) => ({ items, mapHasItems: true, canEdit: true, ...patch }) as never;
const notice = () => screen.queryByRole("region", { name: "Issue sem vínculo com o mapa" });

async function openWork(origin: "external" | "flow_dev" = "external") {
  serveMap(mapFixture({ entities: [entityFixture("bank", { name: "Banco", type: "database" })] }));
  const source = { ...viewOf().source, origin } as ReturnType<typeof viewOf>["source"];
  render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "ready", snapshot: snapshotOf({ source }, publishedDetail()) } }} />);
  await waitFor(() => expect(api.byTask.query).toHaveBeenCalled());
}

describe("WorkMapNotice", () => {
  it("V-11m warns without blocking the stages and disappears after linking", async () => {
    api.byTask.query.mockResolvedValue(linksOf([]));
    await openWork();
    const region = within(await screen.findByRole("region", { name: "Issue sem vínculo com o mapa" }));
    await openDetails();
    expect(screen.getByRole("region", { name: "Reivindicação e permissões" })).toBeTruthy();
    await userEvent.click(region.getByRole("button", { name: "Vincular ao mapa" }));
    await userEvent.type(await region.findByRole("searchbox", { name: "Buscar no mapa" }), "banco");
    await userEvent.click(region.getByRole("button", { name: /^Banco/ }));
    await userEvent.click(region.getByRole("button", { name: "Investigar" }));
    api.byTask.query.mockResolvedValue(linksOf([LINK]));
    await userEvent.click(region.getByRole("button", { name: "Adicionar alvo" }));
    expect(api.add.mutate.mock.calls[0][0]).toMatchObject({ taskId: T, itemId: "bank", operation: "investigate" });
    await waitFor(() => expect(notice()).toBeNull());
  });

  it.each([
    ["an issue from Flow Dev", "flow_dev" as const, linksOf([])],
    ["an empty map", "external" as const, linksOf([], { mapHasItems: false })],
    ["an existing link", "external" as const, linksOf([LINK])],
  ])("V-11n stays quiet for %s", async (_, origin, links) => {
    api.byTask.query.mockResolvedValue(links);
    await openWork(origin);
    await waitFor(() => expect(notice()).toBeNull());
  });

  it("V-11n warns without the action when the person cannot edit", async () => {
    api.byTask.query.mockResolvedValue(linksOf([], { canEdit: false }));
    await openWork();
    const region = within(await screen.findByRole("region", { name: "Issue sem vínculo com o mapa" }));
    expect(region.queryByRole("button")).toBeNull();
  });
});
