import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import { MapTargetPicker, type NewTarget } from "./MapTargetPicker";
import { MapTargetRow } from "./MapTargetRow";
import { useProjectMap } from "./useProjectMap";

const view = () => vi.mocked(trpc.applicationMap.view.query);
const MAP = mapFixture({
  entities: [entityFixture("api", { name: "API", state: "identified" }), entityFixture("bank", { name: "Banco", type: "database", state: "identified" }), entityFixture("coupons", { name: "Cupons", state: "planned" })],
  connections: [connectionFixture("api-bank", ["api", "bank"])],
});
const CHOSEN = { kind: "entity" as const, itemId: "api", name: "API", type: "backend", operation: "change" as const, intent: "Devolver o cupom" };

function Harness({ onAdd }: { onAdd: (target: NewTarget) => void }) {
  const projectMap = useProjectMap("p1");
  return (
    <>
      <ul><MapTargetRow target={CHOSEN} /></ul>
      <MapTargetPicker projectMap={projectMap} chosen={[CHOSEN]} defaultIntent="Guardar o cupom" onAdd={onAdd} />
    </>
  );
}

async function openPicker(onAdd = vi.fn()) {
  view().mockResolvedValue(MAP as never);
  render(<Harness onAdd={onAdd} />);
  return { onAdd, search: await screen.findByRole("searchbox", { name: "Buscar no mapa" }) };
}

const pressed = () => within(screen.getByRole("group", { name: "Operação" })).getByRole("button", { pressed: true }).textContent;

describe("MapTargetPicker", () => {
  it("V-10e starts as Alterar for an identified item, with the title as intent, and as Criar for a planned one", async () => {
    const { search } = await openPicker();
    await userEvent.type(search, "banco");
    await userEvent.click(screen.getByRole("button", { name: /^Banco/ }));
    expect(pressed()).toBe("Alterar");
    expect(screen.getByRole<HTMLInputElement>("textbox", { name: "Intenção" }).value).toBe("Guardar o cupom");
    await userEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Buscar no mapa" }), "cupons");
    await userEvent.click(screen.getByRole("button", { name: /^Cupons/ }));
    expect(pressed()).toBe("Criar");
  });

  it("V-10f says that nothing was found and asks to describe the part in the conversation", async () => {
    const { search } = await openPicker();
    await userEvent.type(search, "pagamentos");
    expect(screen.getByRole("status").textContent).toBe("Nenhum item encontrado. Descreva a parte nova na conversa.");
    expect(screen.queryByRole("listitem", { name: /pagamentos/i })).toBeNull();
  });

  it("V-10g keeps the chosen targets visible and retries when the map does not load", async () => {
    view().mockRejectedValueOnce(new TypeError("Failed to fetch"));
    render(<Harness onAdd={vi.fn()} />);
    expect((await screen.findByRole("alert")).textContent).toContain("Não foi possível carregar o mapa.");
    expect(screen.getByText("Devolver o cupom")).toBeTruthy();
    view().mockResolvedValue(MAP as never);
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByRole("searchbox", { name: "Buscar no mapa" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("V-10h adds a target using only the keyboard, announcing results and blocking chosen items", async () => {
    const { search, onAdd } = await openPicker();
    await userEvent.tab();
    expect(document.activeElement).toBe(search);
    await userEvent.keyboard("banco");
    expect(screen.getByRole("status").textContent).toBe("2 resultados");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: /^API → Banco/ }).disabled).toBe(false);
    await userEvent.tab();
    await userEvent.keyboard("{Enter}");
    expect(document.activeElement).toBe(screen.getByRole("textbox", { name: "Intenção" }));
    await userEvent.keyboard("{Enter}");
    expect(onAdd.mock.calls).toEqual([[{ kind: "entity", itemId: "bank", name: "Banco", type: "database", operation: "change", intent: "Guardar o cupom" }]]);
    await userEvent.keyboard("api");
    const taken = screen.getByRole<HTMLButtonElement>("button", { name: /^API ?Backend/ });
    expect(taken.disabled).toBe(true);
    expect(taken.textContent).toContain("já é alvo");
  });
});
