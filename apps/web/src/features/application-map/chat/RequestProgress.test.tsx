import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { mapFixture, shopMap } from "@/test/applicationMap";
import { activeRequest, chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { MapScreen } from "../components/MapScreen";
import type { MapChatRead, MapRequestSummary, MapView } from "../mapContract";

const read = vi.mocked(trpc.applicationMap.chat.query);
const cancel = vi.mocked(trpc.applicationMap.cancel.mutate);
const retry = vi.mocked(trpc.applicationMap.retry.mutate);
const asked = [message("m1", "user", "Crie uma API")];
const running = chatFixture({ messages: asked, requests: [requestFixture({ state: "running" })], active: activeRequest() });
const failed = (overrides: Partial<MapRequestSummary>) => chatFixture({ messages: asked, requests: [requestFixture({ state: "failed", result: null, ...overrides })] });

async function open(chat: MapChatRead, view: MapView = mapFixture()) {
  read.mockResolvedValue(chat);
  render(<MapScreen projectId="p1" initial={{ kind: "loaded", view }} initialLevelId={null} />);
  await screen.findByText("Crie uma API");
}

describe("map request progress", () => {
  beforeEach(() => {
    stubMap();
    cancel.mockResolvedValue({} as never);
    retry.mockResolvedValue({} as never);
  });

  it.each([["queued", "Na fila"], ["running", "Em execução"]] as const)("V-12b shows a %s request and cancels it", async (state, label) => {
    await open(chatFixture({ messages: asked, requests: [requestFixture({ state })], active: activeRequest({ state }) }));
    expect(screen.getByText(label).getAttribute("role")).toBe("status");
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(cancel).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1" });
  });

  it.each([
    ["agent_missing", "Não encontrei Claude Code nesta máquina. Instale o programa e tente de novo."],
    ["agent_signed_out", "Falta entrar em Claude Code. No terminal desta máquina, rode `claude auth login` e tente de novo."],
    ["usage_limit", "O limite de uso de Claude Code acabou. Espere a liberação ou troque o modelo nas Configurações."],
    ["model_unavailable", "O modelo escolhido não está disponível em Claude Code. Escolha outro nas Configurações."],
    ["timeout", "O tempo acabou antes de Claude Code responder. Tente um pedido menor."],
    ["invalid_output", "A resposta de Claude Code veio em um formato que não dá para gravar. Tente de novo."],
    ["provider_failed", "Não foi possível concluir o pedido. Tente de novo."],
    ["interrupted", "A execução de Claude Code foi interrompida. Tente de novo."],
    ["access_lost", "O acesso ao repositório foi perdido. Confira a sua permissão no GitHub."],
    ["repository_archived", "O repositório está arquivado, então o mapa não aceita mudanças."],
  ] as const)("V-12g explains %s and offers another try", async (reason, text) => {
    await open(failed({ reason }), shopMap());
    expect(screen.getByText(text).tagName).toBe("P");
    expect(screen.getByRole("group", { name: /^Frontend,/ })).not.toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(retry).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1", requestKey: expect.any(String) });
  });

  it.each(["motivo desconhecido", "constructor", ""]) ("V-12g keeps the map visible for an unknown failure %s", async (reason) => {
    await open(failed({ reason: reason as MapRequestSummary["reason"] }), shopMap());
    expect(screen.getByText("Não foi possível concluir o pedido. Tente de novo.")).not.toBeNull();
    expect(screen.getByRole("group", { name: /^Frontend,/ })).not.toBeNull();
  });

  it("V-12g tells a signed out Codex how to sign in and links an unavailable model to the settings", async () => {
    await open(failed({ reason: "agent_signed_out", provider: "codex" }));
    expect(screen.getByText("Falta entrar em Codex. No terminal desta máquina, rode `codex login` e tente de novo.").tagName).toBe("P");
    read.mockResolvedValue(failed({ reason: "model_unavailable" }));
    fireEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect((await screen.findByRole("link", { name: "Abrir Configurações" })).getAttribute("href")).toBe("/projects/p1/settings");
  });

  it("V-12h names the machine that does not answer and the one running the request", async () => {
    await open(chatFixture({ messages: asked, active: activeRequest({ state: "queued", stalledMachine: "desktop" }) }));
    expect(screen.getByText("A máquina desktop não está respondendo. Abra o Flow Dev nela para o pedido andar.").tagName).toBe("P");
    read.mockResolvedValue(chatFixture({ messages: asked, active: activeRequest({ machine: "notebook" }) }));
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect((await screen.findByText("O pedido roda na máquina notebook.")).tagName).toBe("P");
  });

  it("V-12o announces the end of the request once, in Portuguese", async () => {
    vi.useFakeTimers();
    read.mockResolvedValue(running);
    render(<MapScreen projectId="p1" initial={{ kind: "loaded", view: mapFixture() }} initialLevelId={null} />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    const region = screen.getByRole("log");
    expect(region.getAttribute("aria-live")).toBe("polite");
    expect(region.textContent).toBe("");
    const result = { applied: [{ revision: 1, action: "created" as const, itemKind: "entity" as const, itemId: "api", label: "API" }], refused: [] };
    read.mockResolvedValue(chatFixture({ messages: asked, requests: [requestFixture({ result })] }));
    const changes: string[] = [];
    const observer = new MutationObserver(() => changes.push(region.textContent ?? ""));
    observer.observe(region, { childList: true, characterData: true, subtree: true });
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    observer.disconnect();
    expect(changes).toEqual(["Pedido concluído. Gravados: 1. Não gravados: 0."]);
  });
});
