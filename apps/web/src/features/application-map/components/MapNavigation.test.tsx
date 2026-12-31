import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { mockReactFlow } from "@/test/reactFlow";
import { MapScreen } from "./MapScreen";

const MISSING = "Este nível não existe mais no mapa";
const view = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" })] });

function openAt(levelId: string | null, path = levelId ? `/projects/p1/map/${levelId}` : "/projects/p1/map") {
  window.history.replaceState(null, "", path);
  return render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={levelId} />);
}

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
});
