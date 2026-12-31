import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import { mockReactFlow } from "@/test/reactFlow";
import type { MapView } from "../mapContract";
import { MapScreen } from "./MapScreen";

const TYPES = [["frontend", "Loja", "Next.js", "Frontend"], ["backend", "API", "Node", "Backend"], ["database", "Dados", "PostgreSQL", "Banco de dados"], ["worker", "Cobrança", "Node", "Worker"], ["queue", "Pedidos", "RabbitMQ", "Fila"], ["external_service", "Pagamentos", "Stripe", "Serviço externo"]] as const;
const everyType = mapFixture({
  entities: TYPES.map(([type, name, technology]) => entityFixture(type, { type, name, technology })),
  connections: [connectionFixture("c1", ["frontend", "backend"], { protocol: "HTTP" })],
});

function renderMap(view: MapView = everyType) {
  window.history.replaceState(null, "", "/projects/p1/map");
  return render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={null} />);
}

const figure = (name: RegExp) => screen.getByRole("group", { name });
const level = () => within(screen.getByRole("navigation", { name: "Nível do mapa" })).getAllByRole("listitem").at(-1)!.textContent;
const viewport = () => document.querySelector<HTMLElement>(".react-flow__viewport")!.style.transform;
const isSelected = (element: HTMLElement) => element.classList.contains("selected");

describe("map canvas", () => {
  beforeEach(() => {
    mockReactFlow();
    vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue({ messages: [], requests: [], nextCursor: null, active: null, removal: null });
  });

  it("V-11a shows the six types with name, technology and type, and the connection with type, protocol and sense", async () => {
    renderMap();
    for (const [, name, technology, label] of TYPES) {
      const card = within(figure(new RegExp(`^${name}, ${label}`)));
      expect([card.getByText(name).textContent, card.getByText(technology).textContent, card.getByText(label).textContent]).toEqual([name, technology, label]);
    }
    const line = await screen.findByRole("button", { name: "Loja para API: chama · HTTP" });
    expect(line.textContent).toBe("chama · HTTP");
  });

  it("V-11b selects with one click or with Enter and keeps the level", async () => {
    renderMap();
    fireEvent.click(figure(/^API/));
    expect(isSelected(figure(/^API/))).toBe(true);
    fireEvent.keyDown(figure(/^Dados/), { key: "Enter" });
    expect([isSelected(figure(/^Dados/)), isSelected(figure(/^API/))]).toEqual([true, false]);
    expect(level()).toBe("System Design");
  });

  it("V-11c enters the level with the Abrir button or a double click, even when empty", async () => {
    renderMap();
    await userEvent.click(screen.getByRole("button", { name: "Abrir API" }));
    expect(level()).toBe("/API");
    expect(window.location.pathname).toBe("/projects/p1/map/backend");
    expect(screen.queryByRole("group", { name: /^Dados/ })).toBeNull();
    await userEvent.click(screen.getByRole("link", { name: "System Design" }));
    fireEvent.doubleClick(figure(/^Dados/));
    expect(window.location.pathname).toBe("/projects/p1/map/database");
  });

  it("V-11l keeps the figure on Backspace and Delete and offers no editing control", async () => {
    renderMap();
    fireEvent.click(figure(/^API/));
    await userEvent.keyboard("{Backspace}{Delete}");
    expect(figure(/^API/).textContent).toContain("API");
    const editing = /criar|conectar|renomear|editar|remover|excluir|adicionar/i;
    expect(screen.queryAllByRole("button", { name: editing })).toEqual([]);
    expect(screen.queryAllByRole("textbox", { name: editing })).toEqual([]);
  });

  it("V-11n zooms and fits with keyboard buttons named in Portuguese", async () => {
    renderMap();
    const press = async (name: string) => {
      screen.getByRole("button", { name }).focus();
      await userEvent.keyboard("{Enter}");
    };
    await waitFor(() => expect(viewport()).not.toContain("scale(1)"));
    const fitted = viewport();
    await press("Aproximar");
    await waitFor(() => expect(viewport()).not.toBe(fitted));
    const zoomed = viewport();
    await press("Afastar");
    await waitFor(() => expect(viewport()).not.toBe(zoomed));
    await press("Aproximar");
    await press("Enquadrar tudo");
    await waitFor(() => expect(viewport()).toBe(fitted));
  });

  it("V-11q writes the divergent state as text", () => {
    renderMap(mapFixture({ entities: [entityFixture("api", { name: "API", state: "divergent" })] }));
    expect(within(figure(/^API, Backend, Divergente/)).getByText("Divergente").textContent).toBe("Divergente");
  });
});
