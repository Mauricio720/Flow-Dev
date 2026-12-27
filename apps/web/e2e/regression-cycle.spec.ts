import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { addPublishedWorktree, commitBase, createGitRepository } from "./fixtures/gitRepository";
import { BROKEN_CAUSE, REGRESSION_EXECUTE_SCRIPT, REGRESSION_SCRIPT } from "./fixtures/regressionCycleScripts";
import { seedAcceptedReviewCycle } from "./fixtures/reviewCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";
import { stageBar, stageTab } from "./fixtures/stageBar";
import { MANIFEST, TASKS_FOLDER, taskFile } from "./fixtures/taskPlanScripts";

const WITHIN_THIRTY_SECONDS = { timeout: 30_000 };
const ONE_SECOND = { timeout: 1_000 };
const ISSUE_NUMBER = 42;
const BLOCKED_REASON = "Publique depois da Regressão aprovada ou aceita";
const PUBLISH_BUTTON = { name: "Publicar", exact: true };
const START_BUTTON = { name: "Iniciar", exact: true };
const PAGE_MARKER = "flowDevSamePage";
const COMPLETED_TASK_FILES = [
  { path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST },
  { path: `${TASKS_FOLDER}/task_01.md`, content: taskFile("01", "completed", true) },
  { path: `${TASKS_FOLDER}/task_02.md`, content: taskFile("02", "completed", true) },
];

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function expectBlockedPublication(page: Page) {
  await stageTab(page, /^Publicação/).click();
  await expect(stageBar(page).getByText(BLOCKED_REASON)).toBeVisible();
  await expect(stageBar(page).getByRole("button", PUBLISH_BUTTON)).toBeDisabled();
}

async function startRegression(page: Page) {
  await stageTab(page, /^Regressão/).click();
  await expect(stageBar(page).getByText("Não iniciada", { exact: true })).toBeVisible();
  await stageBar(page).getByRole("button", START_BUTTON).click();
  await page.getByRole("dialog", { name: "Iniciar a Regressão" }).getByRole("button", START_BUTTON).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await expect(terminal).toBeVisible(WITHIN_THIRTY_SECONDS);
  await terminal.getByRole("button", { name: "Voltar ao trabalho" }).click();
}

// The screen returns to the flow's current tab when a finished session closes, so the pick is repeated until it holds.
async function expectReleasedPublication(page: Page) {
  await expect(async () => {
    await stageTab(page, /^Publicação/).click();
    await expect(stageBar(page).getByRole("button", PUBLISH_BUTTON)).toBeEnabled(ONE_SECOND);
  }).toPass(WITHIN_THIRTY_SECONDS);
}

test("V-12a a broken Regression blocks publication until the fix is approved in round 2", async ({ page, seed, workSeed, signInAs, db }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Regressão", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  commitBase(clone.path);
  const worktree = await addPublishedWorktree(clone, ISSUE_NUMBER);
  const work = await workSeed.approvedWork(project, operator, { worktree: "worktree", issueNumber: ISSUE_NUMBER });
  const scope = { taskId: work.taskId, projectId: project.id };
  await workSeed.taskSet(scope, COMPLETED_TASK_FILES);
  await seedAcceptedReviewCycle(db, scope, operator);
  await writeSessionScript(worktree.path, REGRESSION_SCRIPT, "regression");
  await writeSessionScript(worktree.path, REGRESSION_EXECUTE_SCRIPT, "regression_execute");
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await page.evaluate((marker) => Reflect.set(window, marker, true), PAGE_MARKER);
  await expectBlockedPublication(page);
  await startRegression(page);
  const report = page.getByRole("article", { name: "Relatório" });
  await expect(stageBar(page).getByText("Aguardando você", { exact: true })).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(report.getByText("1 quebra da feature · 0 já falhavam na base · 0 instáveis")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(report.getByText(BROKEN_CAUSE)).toBeVisible();
  await stageBar(page).getByRole("button", { name: "Corrigir", exact: true }).click();
  await expect(stageBar(page).getByText("Aprovada", { exact: true })).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(page.getByRole("list", { name: "Rodadas" }).getByText("Rodada 2")).toBeVisible();
  await expectReleasedPublication(page);
  await expect(stageBar(page).getByText(BLOCKED_REASON)).toHaveCount(0);
  expect(await page.evaluate((marker) => Reflect.get(window, marker), PAGE_MARKER)).toBe(true);
  await clone.cleanup();
});
