import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { serveMap, serveTask } from "@/test/taskApi";
import { P, detailOf, loadOf, revisionOf } from "@/test/tasks";
import { describedBy, publishButton, renderWorkspace } from "@/test/workspaceHarness";
import type { IssueDraft } from "../contract";

const API_TARGET = { kind: "entity" as const, itemId: "api", operation: "change" as const, intent: "Devolver o cupom", baseRevision: 3, name: "API", type: "backend" };
const COUPON_TARGET = { ...API_TARGET, itemId: "coupons", name: "Cupons antigos" };
const PROPOSAL = { kind: "new_entity" as const, proposalId: "p1", intent: "Avisar o cliente", name: "Notificações", type: "worker" as const, parentId: null, technology: null, responsibility: null };
const SHOP = mapFixture({ entities: [entityFixture("api", { name: "API" }), entityFixture("coupons", { name: "Cupons", removedAt: "2026-12-01T00:00:00.000Z" })] });

function open(input: { mapTargets?: IssueDraft["mapTargets"]; requiresMapTarget: boolean; map?: typeof SHOP }) {
  const detail = detailOf({ currentRevision: revisionOf({ mapTargets: input.mapTargets ?? [] }), requiresMapTarget: input.requiresMapTarget });
  serveTask(detail);
  serveMap(input.map ?? SHOP);
  renderWorkspace(loadOf(detail));
}

const notice = () => screen.findByRole("region", { name: "Alvos e mapa" });
const reviewButton = () => screen.getByRole<HTMLButtonElement>("button", { name: "Revisar publicação" });
const waitForMap = () => waitFor(() => expect(screen.queryByText("Carregando o mapa…")).toBeNull());

describe("MapTargetNotice", () => {
  it.each([["no target", []], ["only a proposal", [PROPOSAL]]])("V-10k blocks publication with %s, says what is missing and focuses the picker", async (_case, mapTargets) => {
    open({ mapTargets, requiresMapTarget: true });
    const region = within(await notice());
    expect(publishButton().disabled).toBe(true);
    expect(describedBy(publishButton())).toBe("Falta um alvo no mapa. Adicione pelo menos um antes de criar a Issue.");
    expect(reviewButton().disabled).toBe(true);
    await userEvent.click(region.getByRole("button", { name: "Adicionar alvo" }));
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("searchbox", { name: "Buscar no mapa" })));
  });

  it("V-10l names the removed target and blocks even with another valid one", async () => {
    open({ mapTargets: [API_TARGET, COUPON_TARGET], requiresMapTarget: true });
    expect((await notice()).textContent).toContain("Saíram do mapa: “Cupons”.");
    expect(publishButton().disabled).toBe(true);
    expect(describedBy(publishButton())).toBe("Há um alvo que saiu do mapa. Tire ou troque antes de criar a Issue.");
    await userEvent.click(screen.getByRole("button", { name: "Ajustar alvos" }));
    await userEvent.click(screen.getByRole("button", { name: "Tirar Cupons" }));
    expect(screen.queryByRole("region", { name: "Alvos e mapa" })).toBeNull();
    expect(describedBy(publishButton())).toContain("Há alterações não salvas");
  });

  it("V-10m warns about an empty map, offers to build it and keeps publication open", async () => {
    open({ requiresMapTarget: true, map: mapFixture() });
    const link = within(await notice()).getByRole("link", { name: "Montar mapa do projeto" });
    expect(link.getAttribute("href")).toBe(`/projects/${P}/map`);
    expect(describedBy(publishButton())).toContain("Revise a publicação");
    expect(reviewButton().disabled).toBe(false);
  });

  it("V-10n does not block a draft without targets when the task does not require them", async () => {
    open({ requiresMapTarget: false });
    await userEvent.click(screen.getByRole("button", { name: "Editar" }));
    await waitForMap();
    expect(await screen.findByRole("searchbox", { name: "Buscar no mapa" })).toBeTruthy();
    expect(screen.queryByRole("region", { name: "Alvos e mapa" })).toBeNull();
    expect(describedBy(publishButton())).toContain("Revise a publicação");
    expect(reviewButton().disabled).toBe(false);
  });
});
