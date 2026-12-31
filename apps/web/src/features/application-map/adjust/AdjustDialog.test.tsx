import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { shopMap } from "@/test/applicationMap";
import { activeRequest, chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { renderMapScreen } from "@/test/mapScreen";
import type { MapChatRead } from "../mapContract";

const read = vi.mocked(trpc.applicationMap.chat.query);
const send = vi.mocked(trpc.applicationMap.send.mutate);
const old = { ...message("m1", "user", "Pedido antigo"), requestId: "r0" };
const oldRequest = requestFixture({ id: "r0" });
const asked = message("m2", "user", "Renomeie para Vendas");
const trigger = () => screen.getByRole("button", { name: /^Ajustar(, pedido em andamento)?$/ });
const dialog = () => within(screen.getByRole("dialog", { name: "Ajustar o mapa" }));
const field = () => dialog().getByRole<HTMLTextAreaElement>("textbox", { name: "Ajuste desejado" });

async function openDialog(options?: Parameters<typeof renderMapScreen>[1]) {
  renderMapScreen(shopMap(), options);
  await waitFor(() => expect(read).toHaveBeenCalled());
  await userEvent.click(trigger());
}

async function adjust(after: Partial<MapChatRead>) {
  read.mockResolvedValue(chatFixture({ messages: [old], requests: [oldRequest] }));
  await openDialog();
  send.mockImplementation(async () => { read.mockResolvedValue(chatFixture({ ...after, messages: [old, asked, ...(after.messages ?? [])], requests: [oldRequest, ...(after.requests ?? [])] })); return {} as never; });
  await userEvent.type(field(), "Renomeie para Vendas");
  await userEvent.click(dialog().getByRole("button", { name: "Ajustar o mapa" }));
  await dialog().findByText("Renomeie para Vendas", { selector: "p" });
}

describe("adjust dialog", () => {
  beforeEach(() => stubMap());

  it("CA-10 shows the level and the item selected with the dialog open and sends both", async () => {
    send.mockResolvedValue({} as never);
    await openDialog({ levelId: "backend" });
    fireEvent.click(screen.getByRole("group", { name: /^Serviço de pedidos,/ }));
    expect(dialog().getByText("Nível: Backend · Selecionado: Serviço de pedidos").tagName).toBe("P");
    await userEvent.type(field(), "Renomeie para Vendas");
    await userEvent.click(dialog().getByRole("button", { name: "Ajustar o mapa" }));
    expect(send).toHaveBeenCalledWith({ projectId: "p1", requestKey: expect.any(String), message: "Renomeie para Vendas", levelId: "backend", selected: { kind: "entity", id: "orders" } });
    await waitFor(() => expect(field().value).toBe(""));
  });

  it("CA-11 shows what was saved and refused for this request only, with the chat minimized", async () => {
    const result = { applied: [{ revision: 2, action: "updated" as const, itemKind: "entity" as const, itemId: "backend", label: "Backend" }], refused: [{ label: "Fila", reason: "Motivo da recusa" }] };
    await adjust({ messages: [message("m3", "assistant", "Renomeei.")], requests: [requestFixture({ result })] });
    expect(dialog().getByRole("region", { name: "Gravado" }).textContent).toContain("Backend");
    expect(dialog().getByRole("region", { name: "Não gravado" }).textContent).toContain("Motivo da recusa");
    expect(dialog().queryByText("Pedido antigo")).toBeNull();
    expect(screen.queryByRole("region", { name: "Chat do mapa" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Abrir chat" }));
    expect(within(screen.getByRole("region", { name: "Chat do mapa" })).getByText("Renomeei.").tagName).toBe("P");
  });

  it("CA-11 shows the question of the agent", async () => {
    await adjust({ messages: [message("m3", "assistant", "Qual serviço?")], requests: [requestFixture()] });
    expect(dialog().getByText("Qual serviço?").tagName).toBe("P");
  });

  it("CA-11 shows the failure with another try", async () => {
    await adjust({ requests: [requestFixture({ state: "failed", reason: "provider_failed", result: null })] });
    await userEvent.click(dialog().getByRole("button", { name: "Tentar de novo" }));
    expect(trpc.applicationMap.retry.mutate).toHaveBeenCalledWith(expect.objectContaining({ requestId: "r1" }));
  });

  it("CA-11 confirms a removal", async () => {
    vi.mocked(trpc.applicationMap.confirmRemoval.mutate).mockResolvedValue({ changed: false, revisions: [2] } as never);
    await adjust({ requests: [requestFixture()], removal: { requestId: "r1", removal: { items: [{ kind: "entity", id: "backend", version: 1, label: "Backend" }], listHash: "hash" } } });
    await userEvent.click(dialog().getByRole("button", { name: "Remover 1 item" }));
    expect(trpc.applicationMap.confirmRemoval.mutate).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1", listHash: "hash" });
  });

  it("CA-12 starts in the field, closes with Esc, returns the focus and keeps the text", async () => {
    await openDialog();
    expect(document.activeElement).toBe(field());
    await userEvent.type(field(), "Texto guardado");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger()));
    await userEvent.click(trigger());
    expect(field().value).toBe("Texto guardado");
  });

  it("CA-12 keeps a running request after closing", async () => {
    await adjust({ requests: [requestFixture({ state: "running", result: null })], active: activeRequest() });
    await userEvent.keyboard("{Escape}");
    expect(trpc.applicationMap.cancel.mutate).not.toHaveBeenCalled();
    expect(trigger().getAttribute("aria-label")).toBe("Ajustar, pedido em andamento");
    await userEvent.click(trigger());
    expect(dialog().getByText("Em execução").getAttribute("role")).toBe("status");
  });
});
