import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { connectionFixture, entityFixture, mapFixture } from "@/test/applicationMap";
import { stubMap } from "@/test/applicationMapChat";
import { renderMapScreen } from "@/test/mapScreen";
import { serveTask, taskApi } from "@/test/taskApi";
import { detailOf } from "@/test/tasks";

const adjustDialog = () => within(screen.getByRole("dialog", { name: "Ajustar o mapa" }));
const panel = () => within(screen.getByRole("dialog", { name: "Criar issue" }));

const shopFloor = mapFixture({
  entities: [entityFixture("api", { name: "API", state: "identified" }), entityFixture("bank", { name: "Banco", type: "database" }), entityFixture("orders", { name: "Pedidos", state: "identified" }), entityFixture("routes", { parentId: "api" }), entityFixture("store", { parentId: "orders" })],
  connections: [connectionFixture("api-bank", ["api", "bank"]), connectionFixture("routes-store", ["routes", "store"]), connectionFixture("store-routes", ["store", "routes"])],
});

async function sendFromPanel(select: () => unknown) {
  window.history.replaceState(null, "", "/projects/p1/map");
  renderMapScreen(shopFloor, { isAdmin: true });
  await select();
  await userEvent.click(screen.getByRole("button", { name: "Ajustar" }));
  await userEvent.type(adjustDialog().getByRole("textbox"), "Separar a cobrança");
  await userEvent.click(adjustDialog().getByRole("button", { name: "Criar issue" }));
  serveTask(detailOf());
  taskApi.start.mutate.mockResolvedValue({ taskId: detailOf().task.id } as never);
  const shown = screen.getByRole("dialog", { name: "Criar issue" }).textContent;
  await userEvent.click(panel().getByRole("button", { name: /^Enviar/ }));
  return { shown, sent: taskApi.start.mutate.mock.calls[0][0] };
}

const figure = (name: RegExp) => () => fireEvent.click(screen.getByRole("group", { name }));
const line = (name: RegExp) => async () => fireEvent.click(await screen.findByRole("button", { name }));

describe("map origin of the issue", () => {
  beforeEach(() => stubMap());

  it("V-11a shows the selected entity with Alterar and sends it as the origin", async () => {
    const { shown, sent } = await sendFromPanel(figure(/^Pedidos,/));
    expect(shown).toContain("Alvo no mapa: Pedidos · Alterar");
    expect(sent).toMatchObject({ projectId: "p1", mapOrigin: { kind: "entity", itemId: "orders" } });
  });

  it("V-11b shows the selected connection and sends it as a connection", async () => {
    const { shown, sent } = await sendFromPanel(line(/^API para Banco/));
    expect(shown).toContain("API → Banco · Alterar");
    expect(sent).toMatchObject({ mapOrigin: { kind: "connection", itemId: "api-bank" } });
  });

  it.each([["nothing selected", () => undefined], ["grouped connections selected", line(/2 conexões$/)]])("V-11c shows no target and sends no origin with %s", async (_case, select) => {
    const { shown, sent } = await sendFromPanel(select);
    expect(shown).not.toContain("Alvo no mapa");
    expect(sent).not.toHaveProperty("mapOrigin");
  });
});
