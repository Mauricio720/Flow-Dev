import { expect, test } from "./fixtures";
import { removeAuthoredTasks } from "./fixtures/authoredTasks";
import { IMPORTED_ISSUE_NUMBER } from "./fixtures/mapIssueSeed";
import { figure, MAP_VIEWPORT } from "./fixtures/mapPage";

const ISSUE_REQUEST = "Guardar o cupom no backend";

let projectId = "";

test.afterEach(async ({ db }) => { if (projectId) await removeAuthoredTasks(db, projectId); });

test("V-14 the author fixes a draft without target by choosing a map item", async ({ page, seed, mapIssueSeed, signInAs }) => {
  const author = await seed.operator({ admin: true });
  const project = await seed.project({ assignedTo: [author] });
  projectId = project.id;
  await mapIssueSeed.bank(project.id);
  const taskId = await mapIssueSeed.draftWithoutTarget(project, author);
  await signInAs(page, author);
  await page.goto(`/projects/${project.id}/issues/${taskId}`);
  const draft = page.getByRole("article", { name: "Draft da issue" });
  const gate = draft.getByRole("region", { name: "Alvos e mapa" });
  await expect(gate).toContainText("O projeto tem mapa");
  await gate.getByRole("button", { name: "Adicionar alvo" }).click();
  await draft.getByRole("searchbox", { name: "Buscar no mapa" }).fill("ban");
  await draft.getByRole("button", { name: /^Banco/ }).click();
  await draft.getByRole("button", { name: "Adicionar alvo" }).first().click();
  await draft.getByRole("button", { name: "Salvar" }).click();
  await expect(draft.getByRole("button", { name: "Salvar" })).toHaveCount(0);
  await page.reload();
  await expect(draft.getByRole("listitem").filter({ hasText: "Banco" })).toContainText("Criar");
  await expect(gate).toHaveCount(0);
});

test("V-15 an issue started from the map keeps the selected item as origin", async ({ page, db, seed, mapSeed, signInAs }) => {
  const admin = await seed.operator({ admin: true });
  const project = await seed.project({ assignedTo: [admin] });
  projectId = project.id;
  const { backendId } = await mapSeed.shop(project.id);
  await signInAs(page, admin);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/map`);
  await figure(page, "Backend, Backend, Planejado").click();
  await page.getByRole("button", { name: "Ajustar" }).click();
  const dialog = page.getByRole("dialog", { name: "Ajustar o mapa" });
  await dialog.getByRole("textbox", { name: "Ajuste desejado" }).fill(ISSUE_REQUEST);
  await dialog.getByRole("button", { name: "Criar issue" }).click();
  const panel = page.getByRole("dialog", { name: "Criar issue" });
  await expect(panel.getByText("Alvo no mapa: Backend · Criar")).toBeVisible();
  await panel.getByRole("button", { name: "Enviar" }).click();
  await expect(panel.getByRole("list", { name: /^Conversa/ })).toContainText(ISSUE_REQUEST);
  const [task] = await db`select map_origin, requires_map_target from tasks where project_id = ${project.id}`;
  expect(task).toMatchObject({ requires_map_target: true, map_origin: { kind: "entity", itemId: backendId, operation: "create" } });
});

test("V-16 an imported issue is linked to the map and found from both sides", async ({ page, seed, workSeed, mapIssueSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ assignedTo: [operator] });
  const { backendId, bankId } = await mapIssueSeed.bank(project.id);
  const taskId = await mapIssueSeed.importedWork(project, operator);
  workSeed.track(taskId);
  await signInAs(page, operator);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/work/${taskId}`);
  const notice = page.getByRole("region", { name: "Issue sem vínculo com o mapa" });
  await notice.getByRole("button", { name: "Vincular ao mapa" }).click();
  await notice.getByRole("searchbox", { name: "Buscar no mapa" }).fill("ban");
  await notice.getByRole("button", { name: /^Banco/ }).click();
  await notice.getByRole("button", { name: "Investigar" }).click();
  await notice.getByRole("button", { name: "Adicionar alvo" }).click();
  await expect(notice).toHaveCount(0);
  await page.getByRole("tab", { name: /^Detalhes/ }).click();
  await page.getByRole("region", { name: "Itens do mapa" }).getByRole("link", { name: "Banco" }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/map/${backendId}\\?item=${bankId}$`));
  const issues = page.getByRole("region", { name: "Issues" });
  await expect(issues).toContainText("Investigar");
  await issues.getByRole("link", { name: new RegExp(`#${IMPORTED_ISSUE_NUMBER}`) }).click();
  await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/work/${taskId}$`));
});
