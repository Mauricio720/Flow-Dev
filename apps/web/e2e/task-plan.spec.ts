import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { writeSessionScript } from "./fixtures/sessionScript";
import { EXECUTION_SCRIPT, GENERATION_SCRIPT, SPEC_PATH } from "./fixtures/taskPlanScripts";

const JOURNEY_GAP_REASON = "A verificação da operadora já passa no ambiente E2E (GitHub falso). Falta a jornada: a sessão falsa de geração grava os 3 arquivos, mas tasks.taskSet.get volta vazio; o roteiro provavelmente precisa simular a skill spec-to-tasks.";
const START_SESSION = { name: "Iniciar sessão" };
const TERMINAL_DIALOG = { name: "Terminal" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function generateTasks(page: Page) {
  await stageTab(page, /^Tarefas/).click();
  await expectStageBarInViewport(page, "Nenhuma tarefa gerada ainda.", { name: "Gerar tarefas" });
  await page.getByRole("button", { name: "Gerar tarefas" }).click();
  const dialog = page.getByRole("dialog", { name: "Gerar as tarefas da spec" });
  await expect(dialog.getByLabel("Modelo")).toHaveValue("opus");
  await expect(dialog.getByLabel("Esforço")).toHaveValue("max");
  await dialog.getByRole("button", START_SESSION).click();
  await page.getByRole("dialog", TERMINAL_DIALOG).getByRole("button", { name: "Voltar ao trabalho" }).click();
  await expect(page.getByRole("list", { name: "Tarefas" }).getByRole("listitem")).toHaveCount(2, WITHIN_TEN_SECONDS);
}

async function planOneSessionPerTask(page: Page) {
  await page.getByRole("tab", { name: "Plano de execução", exact: true }).click();
  await page.getByRole("button", { name: "Uma sessão por tarefa" }).click();
  await page.getByRole("region", { name: "Plano de execução" }).getByLabel("Modelo").nth(1).selectOption("sonnet");
  await page.getByRole("region", { name: "Plano de execução" }).getByLabel("Esforço").nth(1).selectOption("high");
  await stageBar(page).getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Bloqueada: aguardando 01 (Pendente)" })).toBeVisible();
}

test.fixme("V-41 the operator generates the tasks, plans one session per task, runs the first and the second is released", async ({ page, seed, workSeed, signInAs }) => {
  test.info().annotations.push({ type: "journey-gap", description: JOURNEY_GAP_REASON });
  const operator = await seed.operator();
  const project = await seed.project({ label: "Plano", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.specArtifact({ taskId: work.taskId, projectId: project.id }, { path: SPEC_PATH, content: "# Spec do login" });
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await writeSessionScript(clone.path, GENERATION_SCRIPT);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await generateTasks(page);
  await planOneSessionPerTask(page);
  await writeSessionScript(clone.path, EXECUTION_SCRIPT);
  await page.getByRole("button", { name: "Iniciar", exact: true }).click();
  await page.getByRole("dialog", { name: "Iniciar a sessão do plano" }).getByRole("button", START_SESSION).click();
  await expect(page.getByText("Pronta", { exact: true })).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("tab", { name: "Tarefas", exact: true }).click();
  await expect(page.getByRole("button", { name: /^01 — Tarefa 01 .* Concluída$/ })).toBeVisible(WITHIN_TEN_SECONDS);
  await clone.cleanup();
});
