import { expect, test } from "./fixtures";
import { removeAuthoredTasks } from "./fixtures/authoredTasks";
import { ADJUST_REQUEST } from "./fixtures/mapChatScripts";
import { figure, MAP_VIEWPORT } from "./fixtures/mapPage";

const AGENT_TIMEOUT_MS = 15_000;
const ISSUE_REQUEST = "Separar a cobrança do backend";

test("CA-01 CA-03 a member builds the first map from the project, opens a part and reloads", async ({ page, seed, signInAs }) => {
  const member = await seed.operator();
  const project = await seed.project({ assignedTo: [member] });
  await signInAs(page, member);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/map`);
  await page.getByRole("button", { name: "Montar mapa do projeto" }).click();
  await expect(figure(page, "API, Backend, Identificado")).toBeVisible({ timeout: AGENT_TIMEOUT_MS });
  await expect(figure(page, "Site, Frontend, Identificado")).toBeVisible();
  await expect(figure(page, "Site para API: chama")).toBeAttached();
  await expect(page.getByRole("button", { name: "Montar mapa do projeto" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Abrir API" }).click();
  await expect(figure(page, "Pedidos, Backend, Identificado")).toBeVisible();
  await page.reload();
  await expect(figure(page, "Pedidos, Backend, Identificado")).toBeVisible();
});

test.describe("issue from the map", () => {
  let projectId = "";

  test.afterEach(async ({ db }) => { if (projectId) await removeAuthoredTasks(db, projectId); });

  test("CA-10 CA-14 CA-16 an administrator adjusts the map in the dialog and creates an issue without leaving it", async ({ page, seed, mapSeed, signInAs }) => {
    const admin = await seed.operator({ admin: true });
    const project = await seed.project({ assignedTo: [admin] });
    projectId = project.id;
    await mapSeed.shop(project.id);
    await signInAs(page, admin);
    await page.setViewportSize(MAP_VIEWPORT);
    await page.goto(`/projects/${project.id}/map`);
    await figure(page, "Loja, Frontend, Planejado").click();
    await page.getByRole("button", { name: "Ajustar" }).click();
    const dialog = page.getByRole("dialog", { name: "Ajustar o mapa" });
    await expect(dialog.getByText("Nível: System Design · Selecionado: Loja")).toBeVisible();
    await dialog.getByRole("textbox", { name: "Ajuste desejado" }).fill(ADJUST_REQUEST);
    await dialog.getByRole("button", { name: "Ajustar o mapa" }).click();
    await expect(dialog.getByRole("region", { name: "Gravado" })).toContainText("Avisos", { timeout: AGENT_TIMEOUT_MS });
    await expect(figure(page, "Avisos, Fila, Planejado")).toBeAttached();
    await expect(page.getByRole("region", { name: "Chat do mapa" })).toHaveCount(0);
    await dialog.getByRole("textbox", { name: "Ajuste desejado" }).fill(ISSUE_REQUEST);
    await dialog.getByRole("button", { name: "Criar issue" }).click();
    const panel = page.getByRole("dialog", { name: "Criar issue" });
    await expect(panel.getByRole("textbox", { name: "Mensagem para o Issue Author" })).toHaveValue(new RegExp(`^${ISSUE_REQUEST}[\\s\\S]*Item selecionado: Loja$`));
    await panel.getByRole("button", { name: "Enviar" }).click();
    await expect(panel.getByRole("list", { name: /^Conversa/ })).toContainText(ISSUE_REQUEST);
    await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/map$`));
    await page.goto(`/projects/${project.id}/issues`);
    await expect(page.getByRole("navigation", { name: "Intenções" }).getByRole("link", { name: new RegExp(ISSUE_REQUEST) })).toBeVisible();
  });
});
