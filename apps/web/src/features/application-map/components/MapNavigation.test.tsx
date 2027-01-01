import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import { projectMapItemPath } from "@/lib/navigation/projectRoutes";
import { renderMapScreen } from "@/test/mapScreen";
import { mockReactFlow } from "@/test/reactFlow";

const MISSING = "Este nível não existe mais no mapa";
const view = mapFixture({
  entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" }), entityFixture("bank", { name: "Banco", parentId: "backend" }), entityFixture("coupons", { name: "Cupons", parentId: "backend", removedAt: "2026-12-01T00:00:00.000Z" })],
  connections: [connectionFixture("orders-bank", ["orders", "bank"])],
});

function openAt(levelId: string | null, path = levelId ? `/projects/p1/map/${levelId}` : "/projects/p1/map") {
  window.history.replaceState(null, "", path);
  return renderMapScreen(view, { levelId });
}

const inspector = () => screen.getByRole("complementary", { name: "Inspetor" });
const trail = () => screen.getByRole("navigation", { name: "Nível do mapa" });
const trailText = () => within(trail()).getAllByRole("listitem").map((item) => item.textContent).join(" ");

describe("map level navigation", () => {
  beforeEach(() => {
    mockReactFlow();
    vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue({ messages: [], requests: [], nextCursor: null, active: null, removal: null });
  });

  it("V-11d shows the path to the level and leads to each part with its address", async () => {
    openAt("orders");
    expect(trailText()).toBe("System Design /Backend /Pedidos");
    expect(within(trail()).getByRole("link", { name: "Backend" }).getAttribute("href")).toBe("/projects/p1/map/backend");
    await userEvent.click(within(trail()).getByRole("link", { name: "Backend" }));
    expect(window.location.pathname).toBe("/projects/p1/map/backend");
    expect(trailText()).toBe("System Design /Backend");
    await userEvent.click(within(trail()).getByRole("link", { name: "System Design" }));
    expect(window.location.pathname).toBe("/projects/p1/map");
    expect(trailText()).toBe("System Design");
  });

  it("V-11i says the level is gone and links to the main level", async () => {
    openAt("removed-entity");
    expect(screen.getByText(MISSING).closest("[role=status]")).not.toBeNull();
    const link = screen.getByRole("link", { name: "Ir para o nível principal" });
    expect(link.getAttribute("href")).toBe("/projects/p1/map");
    await userEvent.click(link);
    expect(screen.queryByText(MISSING)).toBeNull();
    expect(window.location.pathname).toBe("/projects/p1/map");
  });

  it("V-11p returns to the previous level with the browser Back button without reloading", async () => {
    openAt("orders");
    const before = trail();
    await userEvent.click(within(trail()).getByRole("link", { name: "Backend" }));
    window.history.back();
    await waitFor(() => expect(trailText()).toBe("System Design /Backend /Pedidos"));
    expect(window.location.pathname).toBe("/projects/p1/map/orders");
    expect(trail()).toBe(before);
  });

  it.each([["entity", "bank", "Banco"], ["connection", "orders-bank", "Pedidos → Banco"]])("V-11e opens the level with the %s of the address selected", (_kind, itemId, heading) => {
    const path = projectMapItemPath("p1", "backend", itemId);
    window.history.replaceState(null, "", path);
    renderMapScreen(view, { levelId: "backend", itemId });
    expect(path).toBe(`/projects/p1/map/backend?item=${itemId}`);
    expect(trailText()).toBe("System Design /Backend");
    expect(within(inspector()).getByRole("heading", { level: 2 }).textContent).toBe(heading);
  });

  it.each([["unknown", "nothing-here"], ["removed", "coupons"]])("V-11f opens the level with nothing selected for an %s item", (_kind, itemId) => {
    window.history.replaceState(null, "", projectMapItemPath("p1", "backend", itemId));
    renderMapScreen(view, { levelId: "backend", itemId });
    expect(trailText()).toBe("System Design /Backend");
    expect(within(inspector()).getByText("Selecione uma figura ou uma conexão para ver os dados e o histórico.")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
