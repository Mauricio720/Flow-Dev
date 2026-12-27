import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { DIRECT_REVIEW_CRITERIA_PATH, EXECUTION_REVIEW_SCRIPT, SWITCHED_REVIEW_ROUTE_SCRIPT } from "./fixtures/directExecutionReviewScripts";
import { MANUAL_TEST_SESSION } from "./fixtures/manualTestSeed";
import { BUTTON_TEXT_QUESTION, writeSessionScript } from "./fixtures/sessionScript";
import { stageTab } from "./fixtures/stageBar";

const START = { name: "Iniciar sessão" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const GENERATION_DEADLINE = { timeout: 30_000 };
const SWITCH_CARD = { name: "Proposta de troca de rota" };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function switchToDirectWithOtherReviewer(page: Page, work: { projectId: string; taskId: string }) {
  await page.goto(`/projects/${work.projectId}/work/${work.taskId}`);
  await page.getByRole("button", START).click();
  await page.getByRole("dialog", START).getByRole("button", START).click();
  await page.getByRole("group", { name: BUTTON_TEXT_QUESTION }).getByRole("radio", { name: /Entrar/ }).check({ timeout: 10_000 });
  await page.getByRole("button", { name: "Enviar respostas" }).click();
  const card = page.getByRole("region", SWITCH_CARD);
  await expect(card).toBeVisible(WITHIN_TEN_SECONDS);
  await card.getByRole("group", { name: "Revisão da execução" }).getByRole("radio", { name: "Outro modelo" }).check();
  await card.getByRole("button", { name: "Trocar para execução direta" }).click();
}

test("the switched session shows the review card while it runs and generates the manual test guide after the approval", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Troca com revisão", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator, { route: "prd" });
  await writeSessionScript(clone.path, SWITCHED_REVIEW_ROUTE_SCRIPT, "route");
  await writeSessionScript(clone.path, EXECUTION_REVIEW_SCRIPT, "execution_review");
  await writeSessionScript(clone.path, MANUAL_TEST_SESSION, "manual_test");
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await switchToDirectWithOtherReviewer(page, { projectId: project.id, taskId: work.taskId });
  const criteria = page.getByRole("region", { name: "Critérios de aceite" });
  await expect(criteria.getByText(DIRECT_REVIEW_CRITERIA_PATH)).toBeVisible(WITHIN_TEN_SECONDS);
  await criteria.getByRole("button", { name: "Aprovar critérios" }).click();
  const reviewCard = page.getByRole("region", { name: "Revisão da execução" });
  await expect(reviewCard.getByRole("heading", { name: "Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos" })).toBeVisible(GENERATION_DEADLINE);
  await page.getByRole("dialog", { name: "Terminal" }).getByRole("button", { name: "Voltar ao trabalho" }).click();
  await page.reload();
  await expect(stageTab(page, /^Teste manual/)).toBeVisible(GENERATION_DEADLINE);
  await clone.cleanup();
});
