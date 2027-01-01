import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { openDetails } from "@/test/operatorStages";
import { serveMap } from "@/test/taskApi";
import { CART_PROJECT, P, T, publishedDetail, taskRejection } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import { WorkDetail } from "./WorkDetail";

const api = vi.mocked(trpc.mapLinks, true);
const MOMENT = "2026-12-30T12:00:00.000Z";

function linkOf(patch: Record<string, unknown> = {}) {
  return { id: "l1", kind: "entity", itemId: "bank", name: "Banco", type: "database", state: "active", itemState: "identified", levelId: "backend", operation: "change", intent: "Guardar o cupom", baseRevision: 6, version: 1, createdByUserId: "u1", updatedByUserId: "u1", createdByName: "Bruno", updatedByName: "Bruno", createdAt: MOMENT, updatedAt: MOMENT, ...patch };
}

const linksOf = (items: unknown[], patch: Record<string, unknown> = {}) => ({ items, mapHasItems: true, canEdit: true, ...patch }) as never;
const section = () => within(screen.getByRole("region", { name: "Itens do mapa" }));
const entry = (name: string) => within(section().getByText(name).closest("li")!);

async function openLinks() {
  serveMap(mapFixture({ entities: [entityFixture("bank", { name: "Banco", type: "database" }), entityFixture("api", { name: "API", state: "identified" })] }));
  render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "ready", snapshot: snapshotOf({}, publishedDetail()) } }} />);
  await openDetails();
}

describe("WorkMapLinks", () => {
  it("V-11j shows every field of the links, with a link to the item, and a removed one without it", async () => {
    api.byTask.query.mockResolvedValue(linksOf([linkOf(), linkOf({ id: "l2", itemId: "gone", name: "Fila", state: "Removed", itemState: null, levelId: null, operation: "remove", intent: "Aposentar", version: 2, updatedByName: "Carla" })]));
    await openLinks();
    const link = await section().findByRole("link", { name: "Banco" });
    expect(link.getAttribute("href")).toBe(`/projects/${P}/map/backend?item=bank`);
    const active = link.closest("li")!.textContent;
    for (const part of ["Alterar", "Guardar o cupom", "Estado: Identificado", "Revisão base 6", "Vinculado por Bruno em "]) expect(active).toContain(part);
    const removed = entry("Fila");
    expect(removed.queryByRole("link")).toBeNull();
    expect(removed.getByText(/Estado: Removido/).textContent).toContain("Alterado por Carla");
  });

  it("V-11k adds, changes and removes, refreshing the list", async () => {
    api.byTask.query.mockResolvedValueOnce(linksOf([linkOf()]));
    await openLinks();
    await userEvent.click(await section().findByRole("button", { name: "Vincular ao mapa" }));
    await userEvent.type(await section().findByRole("searchbox", { name: "Buscar no mapa" }), "api");
    await userEvent.click(section().getByRole("button", { name: /^API/ }));
    const both = linksOf([linkOf(), linkOf({ id: "l2", itemId: "api", name: "API" })]);
    api.byTask.query.mockResolvedValue(both);
    await userEvent.click(section().getByRole("button", { name: "Adicionar alvo" }));
    expect(api.add.mutate.mock.calls).toEqual([[{ projectId: P, taskId: T, kind: "entity", itemId: "api", operation: "change", intent: "Corrigir total do carrinho" }]]);
    await userEvent.click(await waitFor(() => entry("API").getByRole("button", { name: "Alterar" })));
    await userEvent.click(entry("API").getByRole("button", { name: "Investigar" }));
    api.byTask.query.mockResolvedValue(linksOf([linkOf(), linkOf({ id: "l2", itemId: "api", name: "API", operation: "investigate", version: 2 })]));
    await userEvent.click(entry("API").getByRole("button", { name: "Salvar" }));
    expect(api.update.mutate.mock.calls).toEqual([[{ projectId: P, taskId: T, linkId: "l2", version: 1, operation: "investigate", intent: "Guardar o cupom" }]]);
    api.byTask.query.mockResolvedValue(linksOf([linkOf()]));
    await userEvent.click(await section().findByRole("button", { name: "Tirar API" }));
    expect(api.remove.mutate.mock.calls).toEqual([[{ projectId: P, taskId: T, linkId: "l2", version: 2 }]]);
    await waitFor(() => expect(section().queryByText("API")).toBeNull());
  });

  it.each([
    ["map_link_conflict", "Este vínculo mudou. Confira o valor atual e tente novamente.", "Valor de outra pessoa"],
    ["map_link_last", "Adicione outro alvo antes de remover o último vínculo.", "Guardar o cupom"],
  ])("V-11k explains %s and shows the current value", async (reason, message, current) => {
    api.byTask.query.mockResolvedValueOnce(linksOf([linkOf()]));
    api.byTask.query.mockResolvedValue(linksOf([linkOf({ intent: current, version: 2 })]));
    api.remove.mutate.mockRejectedValue(taskRejection("CONFLICT", reason));
    await openLinks();
    await userEvent.click(await section().findByRole("button", { name: "Tirar Banco" }));
    expect((await section().findByRole("alert")).textContent).toBe(message);
    expect(await section().findByText(current)).toBeTruthy();
  });

  it("V-11l lists without actions when the person cannot edit", async () => {
    api.byTask.query.mockResolvedValue(linksOf([linkOf()], { canEdit: false }));
    await openLinks();
    expect(await section().findByText("Guardar o cupom")).toBeTruthy();
    expect(section().queryByRole("button")).toBeNull();
  });

  it("V-11l offers to retry when the links fail and keeps the rest of the work", async () => {
    api.byTask.query.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await openLinks();
    expect((await section().findByRole("alert")).textContent).toContain("Não foi possível carregar os itens do mapa.");
    expect(screen.getByRole("region", { name: "Reivindicação e permissões" })).toBeTruthy();
    api.byTask.query.mockResolvedValue(linksOf([linkOf()]));
    await userEvent.click(section().getByRole("button", { name: "Tentar de novo" }));
    expect(await section().findByText("Guardar o cupom")).toBeTruthy();
    expect(section().queryByRole("alert")).toBeNull();
  });
});
