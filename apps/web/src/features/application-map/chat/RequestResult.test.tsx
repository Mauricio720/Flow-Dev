import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { MapScreen } from "../components/MapScreen";
import type { MapRequestResult } from "../mapContract";

const read = vi.mocked(trpc.applicationMap.chat.query);
const view = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" }), entityFixture("web", { name: "Loja" })] });
const change = (revision: number, itemId: string, label: string) => ({ revision, action: "created" as const, itemKind: "entity" as const, itemId, label });
const mixed: MapRequestResult = { applied: [change(1, "web", "Loja"), change(2, "orders", "Pedidos")], refused: [{ label: "Fila", reason: "O mapa atingiu o limite de 300 entidades ativas." }] };

async function open(answer: string, result: MapRequestResult) {
  read.mockResolvedValue(chatFixture({ messages: [message("m1", "user", "Crie as partes"), message("m2", "assistant", answer)], requests: [requestFixture({ result })] }));
  render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={null} />);
  return screen.findByText(answer);
}

describe("map request result", () => {
  beforeEach(() => stubMap());

  it("V-12c lists what was saved and what was not, with the reason, before the answer", async () => {
    const answer = await open("Criei duas partes.", mixed);
    const applied = screen.getByRole("region", { name: "Gravado" });
    const refused = screen.getByRole("region", { name: "Não gravado" });
    expect(within(applied).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["CriadoLoja", "CriadoPedidos"]);
    expect(within(refused).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["FilaO mapa atingiu o limite de 300 entidades ativas."]);
    expect(refused.compareDocumentPosition(answer) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("V-12d shows a question without any list", async () => {
    await open("Qual serviço deve ler a fila?", { applied: [], refused: [] });
    expect(screen.queryByRole("region", { name: "Gravado" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Não gravado" })).toBeNull();
  });

  it("V-12n opens the level of a saved item and selects it", async () => {
    await open("Criei duas partes.", mixed);
    fireEvent.click(within(screen.getByRole("region", { name: "Gravado" })).getByRole("button", { name: "Pedidos" }));
    expect(window.location.pathname).toBe("/projects/p1/map/backend");
    expect(screen.getByText("Nível: Backend · Selecionado: Pedidos").tagName).toBe("P");
    expect(screen.getByRole("group", { name: /^Pedidos,/ }).closest(".react-flow__node")?.classList.contains("selected")).toBe(true);
  });
});
