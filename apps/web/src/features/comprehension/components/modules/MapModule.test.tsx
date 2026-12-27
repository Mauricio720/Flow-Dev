import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contentV2, section, sectionsProps, unitV2 } from "@/test/comprehensionV2";
import { layeredMap } from "@/test/comprehensionModules";
import { ExperienceSections } from "../ExperienceSections";

const content = contentV2([section("s1", [layeredMap()])], { units: [unitV2("u1"), unitV2("u2")] });
const show = () => render(<ExperienceSections {...sectionsProps(content)} />);
const node = (name: string) => [...document.querySelectorAll<HTMLButtonElement>("button[data-emphasis]")].find((button) => button.textContent === name)!;
const emphasisOf = () => Object.fromEntries([...document.querySelectorAll("button[data-emphasis]")].map((button) => [button.textContent, button.getAttribute("data-emphasis")]));

class PanelObserver {
  static width = 0;
  constructor(private readonly notify: (entries: { contentRect: { width: number } }[]) => void) {}
  observe() { this.notify([{ contentRect: { width: PanelObserver.width } }]); }
  disconnect() {}
}

function stubPanelWidth(width: number) {
  PanelObserver.width = width;
  vi.stubGlobal("ResizeObserver", PanelObserver);
}

afterEach(() => vi.unstubAllGlobals());

describe("mapa", () => {
  it("MC V-08d destaca só os vizinhos e as ligações do nó, com detalhe, evidência e condição", async () => {
    const { container } = show();
    expect(within(screen.getByRole("list", { name: "Significados" })).getAllByRole("listitem").map((item) => item.textContent)).toContain("Estrutura");
    await userEvent.click(node("Serviço"));
    expect(emphasisOf()).toEqual({ Rota: "dimmed", Controller: "linked", Serviço: "selected", DAO: "linked", Banco: "dimmed", Contrato: "dimmed", Fila: "dimmed", Log: "dimmed" });
    expect([...container.querySelectorAll("path[data-emphasis='linked']")]).toHaveLength(2);
    expect(screen.getByText("Aplica as regras.")).toBeDefined();
    expect(screen.getAllByText("Comportamento").length).toBeGreaterThan(1);
    expect(screen.getByRole("button", { name: "Evidências de Serviço" })).toBeDefined();
    const links = within(screen.getByRole("list", { name: "Ligações" })).getAllByRole("listitem").map((item) => item.textContent);
    expect(links).toEqual(["Controller → Serviço · condição: se houver regra", "Serviço → DAO"]);
  });

  it("MC V-08e CA-12 em painel estreito mostra lista por região, sem o desenho", () => {
    stubPanelWidth(300);
    const { container } = show();
    const entry = within(screen.getByRole("list", { name: "Aplicação" })).getByText("Serviço").closest("li")!;
    expect(entry.textContent).toContain("Controller → Serviço · condição: se houver regra");
    expect(entry.textContent).toContain("Serviço → DAO");
    expect(entry.textContent).toContain("Comportamento");
    expect(container.querySelector("marker, path[data-emphasis]")).toBeNull();
    expect(container.querySelector("button[data-emphasis]")).toBeNull();
  });
});
