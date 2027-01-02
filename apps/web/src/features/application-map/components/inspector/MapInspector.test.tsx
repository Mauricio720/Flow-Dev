import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import type { MapRevision, MapSelection } from "../../mapContract";
import { MapInspector } from "./MapInspector";

const history = vi.mocked(trpc.applicationMap.history.query);
const map = mapFixture({
  entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend", technology: "Node", responsibility: "Registra pedidos", state: "identified", codeRefs: [{ path: "src/orders.ts", symbol: "createOrder" }] }), entityFixture("shop", { name: "Loja", type: "frontend" })],
  connections: [connectionFixture("c1", ["shop", "orders"], { protocol: "HTTP", evidence: "Informado por Ana", direction: "both" }), connectionFixture("c2", ["orders", "backend"], { type: "depends_on" })],
});

function revision(number: number, overrides: Partial<MapRevision> = {}): MapRevision {
  return { number, itemKind: "entity", itemId: "orders", action: "updated", authorName: "Ana", createdAt: "2026-12-30T12:00:00.000Z", before: { name: "API" }, after: { name: "Pedidos" }, issue: null, ...overrides };
}

const inspect = (selected: MapSelection) => render(<MapInspector projectId="p1" map={map} selected={selected} onSelect={() => {}} />);
const value = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling!.textContent;

describe("map inspector", () => {
  beforeEach(() => {
    history.mockResolvedValue({ items: [], nextCursor: null, found: true });
  });

  it("V-11e shows every data of the entity and its connections", () => {
    inspect({ kind: "entity", id: "orders" });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Pedidos");
    expect(["Tipo", "Estado", "Dentro de", "Tecnologia", "Responsabilidade", "Referências a código", "ID"].map(value)).toEqual(["Backend", "Identificado", "Backend", "Node", "Registra pedidos", "src/orders.ts · createOrder", "orders"]);
    const connections = within(screen.getByRole("region", { name: "Conexões" })).getAllByRole("button");
    expect(connections.map((item) => item.textContent)).toEqual(["Loja → Pedidoschama · HTTP", "Pedidos → Backenddepende de"]);
  });

  it("V-11f shows origin, destination, type, direction, protocol and evidence of a connection", () => {
    inspect({ kind: "connection", id: "c1" });
    expect(["Origem", "Destino", "Tipo", "Direção", "Protocolo", "Evidência"].map(value)).toEqual(["Loja", "Pedidos", "chama", "Nos dois sentidos", "HTTP", "Informado por Ana"]);
  });

  it("V-11g lists both connections of a line that groups two", () => {
    inspect({ kind: "line", connectionIds: ["c1", "c2"] });
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("2 conexões nesta linha");
    expect(screen.getAllByRole("button").map((item) => item.textContent)).toEqual(["Loja → Pedidoschama · HTTP", "Pedidos → Backenddepende de"]);
  });

  it("V-11h names the author of revision 8 with the name before and after and loads the next page", async () => {
    history.mockResolvedValueOnce({ items: [revision(8)], nextCursor: 8, found: true });
    history.mockResolvedValueOnce({ items: [revision(2, { action: "created", before: null, authorName: "Bruno" })], nextCursor: null, found: true });
    inspect({ kind: "entity", id: "orders" });
    const item = (await screen.findByText("Revisão 8 · Ana")).closest("li")!;
    expect(item.textContent).toContain("Nome: API →para Pedidos");
    await userEvent.click(screen.getByRole("button", { name: "Ver mais" }));
    expect((await screen.findByText("Revisão 2 · Bruno")).closest("li")!.textContent).toContain("Criado");
    expect(history).toHaveBeenLastCalledWith({ projectId: "p1", itemId: "orders", cursor: 8 });
    expect(screen.queryByRole("button", { name: "Ver mais" })).toBeNull();
  });

  it("V-12o links the issue of a revision next to its author", async () => {
    history.mockResolvedValueOnce({ items: [revision(9, { issue: { taskId: "t12", issueNumber: 12 } }), revision(8)], nextCursor: null, found: true });
    inspect({ kind: "entity", id: "orders" });
    const link = await screen.findByRole("link", { name: "#12" });
    expect(link.getAttribute("href")).toContain("t12");
    expect(link.closest("p")!.textContent).toBe("Revisão 9 · Ana · #12");
    expect(screen.getByText("Revisão 8 · Ana")).toBeTruthy();
  });
});
