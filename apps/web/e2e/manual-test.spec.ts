import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { COMPLETE_LAST_TASK, MANUAL_TEST_SESSION, MANUAL_TEST_STEPS, MANUAL_TEST_TASK_FILES, MANUAL_TEST_URL, launcherCallsFor } from "./fixtures/manualTestSeed";
import { writeSessionScript } from "./fixtures/sessionScript";
import { stageBar, stageTab } from "./fixtures/stageBar";

const GENERATION_DEADLINE = { timeout: 30_000 };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const TALL_VIEWPORT = { width: 1280, height: 2000 };
const MANUAL_TEST_TAB = /^Teste manual/;
const PRODUCTION_PARTS = ["Variáveis de ambiente", "Migrations", "Pacotes", "Outros"];

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function runLastTask(page: Page) {
  await stageTab(page, /^Tarefas/).click();
  await page.getByRole("tab", { name: "Plano de execução", exact: true }).click();
  const plan = page.getByRole("region", { name: "Plano de execução" });
  await plan.getByRole("button", { name: "Nova sessão" }).click();
  const unassigned = plan.getByRole("region", { name: "Sem sessão" });
  await unassigned.getByRole("listitem").filter({ hasText: "Tarefa 05" }).dragTo(plan.getByRole("listitem", { name: "Sessão 1" }).getByRole("heading"));
  await expect(plan.getByRole("listitem", { name: "Sessão 1" }).getByText("Tarefa 05")).toBeVisible();
  await stageBar(page).getByRole("button", { name: "Salvar" }).click();
  await stageBar(page).getByRole("button", { name: "Executar o plano" }).click();
}

test("V-13 the last task finishes, the instructions get generated and the operator opens the project to test", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Teste manual", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, MANUAL_TEST_TASK_FILES);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await writeSessionScript(clone.path, COMPLETE_LAST_TASK);
  await writeSessionScript(clone.path, MANUAL_TEST_SESSION, "manual_test");
  await page.setViewportSize(TALL_VIEWPORT);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await expect(stageTab(page, MANUAL_TEST_TAB)).toHaveCount(0);
  await runLastTask(page);
  await expect(stageTab(page, MANUAL_TEST_TAB)).toBeVisible(GENERATION_DEADLINE);
  await stageTab(page, MANUAL_TEST_TAB).click();
  await expect(stageBar(page).getByText(/^Instruções prontas · geradas em \d{2}\/\d{2} \d{2}:\d{2}$/)).toBeVisible(GENERATION_DEADLINE);
  await page.getByRole("tab", { name: "Produção", exact: true }).click();
  for (const part of PRODUCTION_PARTS) await expect(page.getByRole("heading", { name: part })).toBeVisible();
  await page.getByRole("tab", { name: "Teste local", exact: true }).click();
  await expect(page.getByRole("list", { name: "Passos de preparo" }).getByRole("listitem")).toHaveText(MANUAL_TEST_STEPS);
  const openForTest = stageBar(page).getByRole("button", { name: "Abrir para testar" });
  await openForTest.press("Enter");
  await expect(page.getByText(`Terminal aberto. O navegador abre quando ${MANUAL_TEST_URL} responder.`)).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(openForTest).toBeFocused();
  expect(await launcherCallsFor(clone.path)).toEqual([{ folder: clone.path, steps: MANUAL_TEST_STEPS, url: MANUAL_TEST_URL }]);
  await clone.cleanup();
});
