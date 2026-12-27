import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { DIRECT_REVIEW_CRITERIA_PATH, DIRECT_REVIEW_ROUTE_SCRIPT, EXECUTION_REVIEW_SCRIPT } from "./fixtures/directExecutionReviewScripts";
import { writeSessionScript } from "./fixtures/sessionScript";

const START_SESSION = { name: "Iniciar sessão" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const ROUND_ONE_FIX_REQUEST = /^A revisão da rodada 1 marcou pendências em `docs\/specs\/revisao-na-execucao-direta\/revisao\.md`/;

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function startDirectSession(page: Page, projectId: string, taskId: string) {
  await page.goto(`/projects/${projectId}/work/${taskId}`);
  await page.getByRole("button", START_SESSION).click();
  const launch = page.getByRole("dialog", START_SESSION);
  const reviewer = launch.getByRole("group", { name: "Revisão da execução" });
  await reviewer.getByRole("radio", { name: "Outro modelo" }).check();
  await expect(reviewer.getByLabel("Agente")).toHaveValue("claude");
  await launch.getByRole("button", START_SESSION).click();
  await expect(page.getByRole("dialog", { name: "Terminal" })).toBeVisible();
  await expect(page.getByText("Proposta de critérios.")).toBeVisible(WITHIN_TEN_SECONDS);
}

test("V-12 the operator opens a direct session with another reviewer, fixes the pending round and publishes without the Revisão tab", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Revisão simples", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, DIRECT_REVIEW_ROUTE_SCRIPT, "route");
  await writeSessionScript(clone.path, EXECUTION_REVIEW_SCRIPT, "execution_review");
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startDirectSession(page, project.id, work.taskId);
  const criteria = page.getByRole("region", { name: "Critérios de aceite" });
  await expect(criteria.getByText(DIRECT_REVIEW_CRITERIA_PATH)).toBeVisible(WITHIN_TEN_SECONDS);
  await criteria.getByRole("button", { name: "Aprovar critérios" }).click();
  const card = page.getByRole("region", { name: "Revisão da execução" });
  const conversation = page.getByRole("list", { name: "Conversa com o Claude" });
  await expect(conversation.getByText(ROUND_ONE_FIX_REQUEST)).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(conversation.getByText("Corrigi a pendência da revisão.")).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(card.getByRole("heading", { name: "Revisão da execução · rodada 2 · Aprovada · 4 de 4 critérios cumpridos" })).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("dialog", { name: "Terminal" }).getByRole("button", { name: "Voltar ao trabalho" }).click();
  await page.reload();
  await expect(page.getByRole("tab", { name: /^Revisão/ })).toHaveCount(0);
  const publicationTab = page.getByRole("tab", { name: /^Publicação/ });
  await expect(publicationTab).toBeVisible(WITHIN_TEN_SECONDS);
  await publicationTab.click();
  await expect(page.getByRole("button", { name: "Publicar" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Aceitar/ })).toHaveCount(0);
  await expect(page.getByText("Publique depois da revisão da execução")).toHaveCount(0);
  await clone.cleanup();
});
