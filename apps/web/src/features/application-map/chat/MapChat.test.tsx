import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { activeRequest, chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { trpcFailure } from "@/test/projects";
import { MapScreen } from "../components/MapScreen";
import type { MapView } from "../mapContract";

const read = vi.mocked(trpc.applicationMap.chat.query);
const send = vi.mocked(trpc.applicationMap.send.mutate);
const empty = mapFixture();
const nested = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" })] });
const EXAMPLE = "Um frontend Next.js que chama um backend em Node, que lê e grava em um banco PostgreSQL";

const open = (view: MapView, levelId: string | null = null) => render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={levelId} />);
const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pedido para o mapa" });
const sendButton = () => screen.getByRole("button", { name: "Enviar" });

describe("map chat", () => {
  beforeEach(() => {
    stubMap();
    send.mockResolvedValue({} as never);
  });

  it("V-12a guides an empty map with examples that fill the field without sending", async () => {
    open(empty);
    expect(screen.getByRole("region", { name: "Comece por um exemplo" }).textContent).toContain(EXAMPLE);
    await userEvent.click(screen.getByRole("button", { name: EXAMPLE }));
    expect(field().value).toBe(EXAMPLE);
    expect(send).not.toHaveBeenCalled();
  });

  it("V-12i keeps the text and the reason when another request is active, and sends once on a double click", async () => {
    const failure = Object.assign(trpcFailure("CONFLICT"), { message: "Você já tem um pedido do mapa em andamento neste projeto." });
    send.mockImplementation(() => new Promise((_, reject) => setTimeout(() => reject(failure), 100)) as never);
    open(empty);
    await userEvent.type(field(), "Crie uma fila");
    await userEvent.dblClick(sendButton());
    expect((await screen.findByRole("alert")).textContent).toBe("Você já tem um pedido do mapa em andamento neste projeto.");
    expect(field().value).toBe("Crie uma fila");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("V-12m shows the level and the selection and sends both IDs", async () => {
    open(nested, "backend");
    fireEvent.click(screen.getByRole("group", { name: /^Pedidos,/ }));
    expect(screen.getByText("Nível: Backend · Selecionado: Pedidos").tagName).toBe("P");
    await userEvent.type(field(), "Renomeie para Vendas{Enter}");
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ projectId: "p1", message: "Renomeie para Vendas", levelId: "backend", selected: { kind: "entity", id: "orders" } }));
    await vi.waitFor(() => expect(field().value).toBe(""));
  });

  it("V-12p brings back a running request after reloading and then its result", async () => {
    vi.useFakeTimers();
    read.mockResolvedValue(chatFixture({ messages: [message("m1", "user", "Crie uma API")], requests: [requestFixture({ state: "running" })], active: activeRequest() }));
    open(empty);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getByText("Crie uma API").tagName).toBe("P");
    expect(screen.getByText("Em execução").getAttribute("role")).toBe("status");
    read.mockResolvedValue(chatFixture({ messages: [message("m1", "user", "Crie uma API"), message("m2", "assistant", "Criei a API.")], requests: [requestFixture({ state: "done" })] }));
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    expect(screen.getByText("Criei a API.").tagName).toBe("P");
    expect(screen.queryByText("Em execução")).toBeNull();
  });
});
