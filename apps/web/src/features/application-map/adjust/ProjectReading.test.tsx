import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { entityFixture, mapFixture, shopMap } from "@/test/applicationMap";
import { activeRequest, chatFixture, message, requestFixture, stubMap } from "@/test/applicationMapChat";
import { renderMapScreen } from "@/test/mapScreen";
import { trpcFailure } from "@/test/projects";
import type { MapChatRead } from "../mapContract";

const read = vi.mocked(trpc.applicationMap.chat.query);
const startReading = vi.mocked(trpc.applicationMap.startReading.mutate);
const cancel = vi.mocked(trpc.applicationMap.cancel.mutate);
const asked = message("m1", "user", "Montar mapa do projeto");
const running = chatFixture({ messages: [asked], requests: [requestFixture({ state: "running", result: null })], active: activeRequest() });
const buildButton = () => screen.queryByRole<HTMLButtonElement>("button", { name: "Montar mapa do projeto" });
const dialog = () => within(screen.getByRole("dialog", { name: "Ajustar o mapa" }));

async function build(after: MapChatRead) {
  renderMapScreen(mapFixture());
  await waitFor(() => expect(buildButton()?.disabled).toBe(false));
  startReading.mockImplementation(async () => { read.mockResolvedValue(after); return {} as never; });
  await userEvent.click(buildButton()!);
}

describe("map built from the project", () => {
  beforeEach(() => stubMap());

  it("CA-01 offers the reading only while the map has no active entity", async () => {
    const removed = renderMapScreen(mapFixture({ entities: [entityFixture("old", { removedAt: "2026-12-30T12:00:00.000Z" })] }));
    await waitFor(() => expect(buildButton()?.disabled).toBe(false));
    removed.unmount();
    renderMapScreen(shopMap());
    expect(buildButton()).toBeNull();
  });

  it("CA-17 blocks the reading of an archived repository and shows the reason", async () => {
    renderMapScreen(mapFixture({ readOnlyReason: "O repositório está arquivado." }));
    await waitFor(() => expect(read).toHaveBeenCalled());
    expect(buildButton()!.disabled).toBe(true);
    expect(screen.getByText("O repositório está arquivado.").getAttribute("role")).toBe("status");
  });

  it("CA-05 starts the reading, shows its progress with the chat minimized and cancels it", async () => {
    await build(running);
    expect(startReading).toHaveBeenCalledWith({ projectId: "p1", requestKey: expect.any(String) });
    expect((await dialog().findByText("Em execução")).getAttribute("role")).toBe("status");
    expect(screen.queryByRole("region", { name: "Chat do mapa" })).toBeNull();
    expect(buildButton()!.disabled).toBe(true);
    cancel.mockResolvedValue({} as never);
    await userEvent.click(dialog().getByRole("button", { name: "Cancelar" }));
    expect(cancel).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1" });
  });

  it("CA-05 offers another try after a failure", async () => {
    await build(chatFixture({ messages: [asked], requests: [requestFixture({ state: "failed", reason: "timeout", result: null })] }));
    await userEvent.click(await dialog().findByRole("button", { name: "Tentar de novo" }));
    expect(trpc.applicationMap.retry.mutate).toHaveBeenCalledWith({ projectId: "p1", requestId: "r1", requestKey: expect.any(String) });
  });

  it("CA-07 explains that the map gained items during the reading, without another try", async () => {
    await build(chatFixture({ messages: [asked], requests: [requestFixture({ state: "failed", reason: "map_not_empty", result: null })] }));
    expect((await dialog().findByText("O mapa ganhou itens durante a leitura do projeto, então nada dela foi gravado.")).tagName).toBe("P");
    expect(dialog().queryByRole("button", { name: "Tentar de novo" })).toBeNull();
  });

  it("CA-01 shows the refusal of the server", async () => {
    const refusal = "O mapa já tem itens. A leitura do projeto só monta um mapa vazio.";
    renderMapScreen(mapFixture());
    await waitFor(() => expect(buildButton()?.disabled).toBe(false));
    startReading.mockRejectedValue(Object.assign(trpcFailure("CONFLICT"), { message: refusal }));
    await userEvent.click(buildButton()!);
    expect((await dialog().findByRole("alert")).textContent).toBe(refusal);
  });

  it("CA-08 shows the notice of a repository without code and keeps the examples in the empty map", async () => {
    const notice = "O repositório ainda não tem código de aplicação para ler.";
    await build(chatFixture({ messages: [asked, message("m2", "assistant", notice)], requests: [requestFixture()] }));
    expect((await dialog().findByText(notice)).tagName).toBe("P");
    expect(buildButton()!.disabled).toBe(false);
  });

  it("CA-08 fills the field with an example without sending", async () => {
    renderMapScreen(mapFixture());
    await userEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    const example = (await dialog().findAllByRole("button", { name: /^Um frontend/ }))[0]!;
    await userEvent.click(example);
    expect(dialog().getByRole<HTMLTextAreaElement>("textbox", { name: "Ajuste desejado" }).value).toBe(example.textContent);
    expect(trpc.applicationMap.send.mutate).not.toHaveBeenCalled();
  });
});
