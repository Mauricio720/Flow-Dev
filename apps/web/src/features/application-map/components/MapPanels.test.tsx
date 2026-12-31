import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { mockViewport } from "@/test/reactFlow";
import type { MapView } from "../mapContract";
import { MapScreen } from "./MapScreen";

const ARCHIVED = "O repositório está arquivado e o mapa é somente leitura.";
const nested = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" })] });
const open = (view: MapView, levelId: string | null = null) => render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={levelId} />);
const field = () => screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Pedido para o mapa" });
const inspector = () => screen.queryByRole("complementary", { name: "Inspetor" });
const chat = () => screen.queryByRole("region", { name: "Chat do mapa" });
const disabled = (name: string) => screen.getByRole<HTMLButtonElement>("button", { name }).disabled;

describe("map panels", () => {
  beforeEach(() => stubMap());

  it("V-11o keeps the typed text when someone else removes the open level", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    open(nested, "backend");
    await userEvent.type(field(), "Crie uma fila");
    vi.mocked(trpc.applicationMap.view.query).mockResolvedValue(mapFixture({ revision: 2 }) as never);
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(screen.getByText("Este nível não existe mais no mapa").tagName).toBe("P");
    expect(field().value).toBe("Crie uma fila");
  });

  it("V-12j lets an archived map be read and blocks sending, confirming and retrying, with the reason", async () => {
    const removal = { requestId: "r0", removal: { items: [{ kind: "entity" as const, id: "orders", version: 1, label: "Pedidos" }], listHash: "hash" } };
    vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue(chatFixture({ messages: [message("m1", "user", "Crie uma API")], requests: [requestFixture({ state: "failed", reason: "timeout", result: null })], removal }));
    open({ ...nested, readOnlyReason: ARCHIVED });
    expect((await screen.findByText("Crie uma API")).tagName).toBe("P");
    expect(within(chat()!).getByText(ARCHIVED).tagName).toBe("P");
    expect(field().disabled).toBe(true);
    expect([disabled("Enviar"), disabled("Tentar de novo"), disabled("Remover 1 item")]).toEqual([true, true, true]);
  });

  it("V-12q shows inspector and chat together on a wide screen", () => {
    mockViewport(1280);
    open(nested);
    expect([inspector(), chat()].map(Boolean)).toEqual([true, true]);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("V-12q turns them into tabs between lg and xl, keeping the typed text", async () => {
    mockViewport(1100);
    open(nested);
    await userEvent.type(field(), "Crie uma fila");
    await userEvent.click(screen.getByRole("tab", { name: "Inspetor" }));
    expect([inspector(), chat()].map(Boolean)).toEqual([true, false]);
    await userEvent.click(screen.getByRole("tab", { name: "Chat" }));
    expect(field().value).toBe("Crie uma fila");
  });

  it("V-12q puts them in a drawer below lg", async () => {
    mockViewport(800);
    open(nested);
    expect([inspector(), chat()]).toEqual([null, null]);
    await userEvent.click(screen.getByRole("button", { name: "Abrir inspetor e chat" }));
    const drawer = within(screen.getByRole("dialog", { name: "Inspetor e chat" }));
    expect(drawer.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Inspetor", "Chat"]);
    expect(drawer.getByRole("textbox", { name: "Pedido para o mapa" }).tagName).toBe("TEXTAREA");
  });
});
