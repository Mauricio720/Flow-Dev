import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { shopMap } from "@/test/applicationMap";
import { stubMap } from "@/test/applicationMapChat";
import { renderMapScreen } from "@/test/mapScreen";
import { serveTask, taskApi } from "@/test/taskApi";
import { detailOf } from "@/test/tasks";

const MAP_PATH = "/projects/p1/map/backend";
const PREFILLED = ["Separar a cobrança", "", "Contexto do mapa de System Design:", "- Nível: System Design / Backend", "- Item selecionado: Serviço de pedidos", "- Referências a código:", "  - src/orders.ts (createOrder)"].join("\n");
const map = shopMap();
const view = { ...map, entities: map.entities.map((entity) => entity.id === "orders" ? { ...entity, codeRefs: [{ path: "src/orders.ts", symbol: "createOrder" }] } : entity) };
const adjustDialog = () => within(screen.getByRole("dialog", { name: "Ajustar o mapa" }));
const panel = () => within(screen.getByRole("dialog", { name: "Criar issue" }));
const message = () => panel().getByRole<HTMLTextAreaElement>("textbox");

async function openAdjust(isAdmin: boolean) {
  window.history.replaceState(null, "", MAP_PATH);
  renderMapScreen(view, { levelId: "backend", isAdmin });
  fireEvent.click(screen.getByRole("group", { name: /^Serviço de pedidos,/ }));
  await userEvent.click(screen.getByRole("button", { name: "Ajustar" }));
  await userEvent.type(adjustDialog().getByRole("textbox"), "Separar a cobrança");
}

async function openPanel() {
  await openAdjust(true);
  await userEvent.click(adjustDialog().getByRole("button", { name: "Criar issue" }));
}

describe("issue from the map", () => {
  beforeEach(() => stubMap());

  it("CA-13 V-11d hides the option from a member who is not an administrator", async () => {
    await openAdjust(false);
    expect(adjustDialog().queryByRole("button", { name: "Criar issue" })).toBeNull();
  });

  it("CA-13 CA-15 opens the conversation filled with the adjustment and its context, creating nothing", async () => {
    await openPanel();
    expect(message().value).toBe(PREFILLED);
    await userEvent.type(message(), " e testar");
    expect(message().value).toBe(`${PREFILLED} e testar`);
    expect(trpc.applicationMap.send.mutate).not.toHaveBeenCalled();
    expect(taskApi.start.mutate).not.toHaveBeenCalled();
  });

  it("CA-14 brings the resources of the conversation without history or sources, on the same address", async () => {
    await openPanel();
    expect(panel().getByRole("button", { name: /anexar/i })).not.toBeNull();
    expect(panel().getByRole("button", { name: /ditar|ditado/i })).not.toBeNull();
    expect(panel().queryByRole("navigation")).toBeNull();
    expect(panel().queryByText(/fontes/i)).toBeNull();
    expect(taskApi.list.query).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe(MAP_PATH);
  });

  it("CA-15 CA-16 creates the task on sending and continues in the panel, on the same address", async () => {
    const detail = detailOf();
    serveTask(detail);
    taskApi.start.mutate.mockResolvedValue({ taskId: detail.task.id } as never);
    await openPanel();
    await userEvent.click(panel().getByRole("button", { name: /^Enviar/ }));
    expect(taskApi.start.mutate).toHaveBeenCalledWith(expect.objectContaining({ projectId: "p1", message: PREFILLED }));
    await waitFor(() => expect(taskApi.byId.query).toHaveBeenCalledWith(expect.objectContaining({ projectId: "p1", taskId: detail.task.id })));
    expect(await panel().findByRole("list", { name: `Conversa: ${detail.task.title}` })).not.toBeNull();
    expect(window.location.pathname).toBe(MAP_PATH);
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    expect(adjustDialog().getByRole<HTMLTextAreaElement>("textbox").value).toBe("");
  });

  it("CA-16 creates nothing when closed before sending, keeps the adjustment and returns the focus", async () => {
    await openPanel();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(taskApi.start.mutate).not.toHaveBeenCalled();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Ajustar" })));
    await userEvent.click(screen.getByRole("button", { name: "Ajustar" }));
    expect(adjustDialog().getByRole<HTMLTextAreaElement>("textbox").value).toBe("Separar a cobrança");
  });
});
