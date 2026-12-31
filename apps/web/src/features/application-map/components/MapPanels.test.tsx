import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture } from "@/test/applicationMap";
import { openChat, renderMapChat, renderMapScreen } from "@/test/mapScreen";
import { chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { mockViewport } from "@/test/reactFlow";
import type { MapView } from "../mapContract";

const ARCHIVED = "O repositório está arquivado e o mapa é somente leitura.";
const nested = mapFixture({ entities: [entityFixture("backend", { name: "Backend" }), entityFixture("orders", { name: "Pedidos", parentId: "backend" })] });
const open = (view: MapView, levelId: string | null = null) => renderMapChat(view, { levelId });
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

  it("CA-09 shows inspector and the opened chat together on a wide screen", () => {
    mockViewport(1280);
    renderMapScreen(nested);
    expect([inspector(), chat()].map(Boolean)).toEqual([true, false]);
    openChat();
    expect([inspector(), chat()].map(Boolean)).toEqual([true, true]);
    expect(screen.queryByRole("tablist")).toBeNull();
  });

  it("CA-09 turns them into tabs between lg and xl, keeping the typed text after minimizing", async () => {
    mockViewport(1100);
    renderMapScreen(nested);
    expect([inspector(), chat()].map(Boolean)).toEqual([true, false]);
    expect(screen.queryByRole("tablist")).toBeNull();
    openChat();
    await userEvent.type(field(), "Crie uma fila");
    await userEvent.click(screen.getByRole("tab", { name: "Inspetor" }));
    expect([inspector(), chat()].map(Boolean)).toEqual([true, false]);
    await userEvent.click(screen.getByRole("button", { name: "Minimizar chat" }));
    expect([inspector(), chat()].map(Boolean)).toEqual([true, false]);
    openChat();
    expect(field().value).toBe("Crie uma fila");
  });

  it("CA-09 keeps each one in its own drawer below lg, with the chat closed at first", async () => {
    mockViewport(800);
    renderMapScreen(nested);
    expect([inspector(), chat()]).toEqual([null, null]);
    await userEvent.click(screen.getByRole("button", { name: "Abrir inspetor" }));
    expect(within(screen.getByRole("dialog", { name: "Inspetor" })).getByRole("complementary", { name: "Inspetor" })).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Abrir chat" }));
    expect(within(screen.getByRole("dialog", { name: "Chat" })).getByRole("textbox", { name: "Pedido para o mapa" }).tagName).toBe("TEXTAREA");
    await userEvent.keyboard("{Escape}");
    expect(chat()).toBeNull();
  });

  it("CA-09 opens and minimizes the chat with the keyboard", async () => {
    renderMapScreen(nested);
    const toggle = screen.getByRole("button", { name: "Abrir chat" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(chat()).not.toBeNull();
    expect(screen.getByRole("button", { name: "Minimizar chat" }).getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{Enter}");
    expect(chat()).toBeNull();
  });
});
