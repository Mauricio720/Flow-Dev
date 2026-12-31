import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { REMOVE_REQUEST, RESTORE_REQUEST, SYSTEM_REQUEST } from "./fixtures/mapChatScripts";
import { figure, MAP_VIEWPORT, openChat } from "./fixtures/mapPage";
import { openProjectMenu } from "./fixtures/projectMenu";

const AGENT_TIMEOUT_MS = 15_000;
const FIGURE_NAMES = ["Admin, Frontend, Planejado", "Banco, Banco de dados, Planejado", "Cobrança, Worker, Planejado", "Fila de pedidos, Fila, Planejado", "Gateway, Backend, Planejado", "Loja, Frontend, Planejado", "Pedidos, Backend, Planejado"];
const LINE_NAMES = ["Admin para Gateway: chama", "Cobrança para Fila de pedidos: consome", "Gateway para Pedidos: chama", "Loja para Gateway: chama", "Pedidos para Banco: grava", "Pedidos para Fila de pedidos: publica"];

async function ask(chat: Locator, request: string) {
  await chat.getByRole("textbox", { name: "Pedido para o mapa" }).fill(request);
  await chat.getByRole("button", { name: "Enviar" }).click();
}

async function expectWholeSystem(page: Page) {
  for (const name of FIGURE_NAMES) await expect(figure(page, name)).toBeVisible({ timeout: AGENT_TIMEOUT_MS });
  for (const name of LINE_NAMES) await expect(figure(page, name)).toBeAttached();
}

async function removeGateway(page: Page, chat: Locator) {
  await ask(chat, REMOVE_REQUEST);
  const removal = chat.getByRole("region", { name: "Confirmar remoção" });
  await removal.getByRole("button", { name: "Remover 4 itens" }).click({ timeout: AGENT_TIMEOUT_MS });
  await expect(figure(page, "Gateway, Backend, Planejado")).toHaveCount(0);
  await expect(figure(page, "Loja para Gateway: chama")).toHaveCount(0);
}

test("MC V-13a a member builds the map by chat, removes a part with confirmation, brings it back and reloads", async ({ page, seed, signInAs }) => {
  const member = await seed.operator();
  const project = await seed.project({ assignedTo: [member] });
  await signInAs(page, member);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/work`);
  await (await openProjectMenu(page)).getByRole("navigation", { name: "Menus do projeto" }).getByRole("link", { name: "Mapa" }).click();
  const chat = page.getByRole("region", { name: "Chat do mapa" });
  await openChat(page);
  await ask(chat, SYSTEM_REQUEST);
  await expectWholeSystem(page);
  await expect(chat.getByRole("region", { name: "Gravado" }).getByRole("listitem")).toHaveCount(FIGURE_NAMES.length + LINE_NAMES.length);
  await removeGateway(page, chat);
  await ask(chat, RESTORE_REQUEST);
  await expectWholeSystem(page);
  await page.reload();
  await expectWholeSystem(page);
  await openChat(page);
  await expect(chat.getByText(RESTORE_REQUEST)).toBeVisible();
});
