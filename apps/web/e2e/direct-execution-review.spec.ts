import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { DIRECT_REVIEW_ROUTE_SCRIPT, DIRECT_REVIEW_SCRIPT, DIRECT_REVIEW_CRITERIA_PATH, writeSessionScript } from "./fixtures/sessionScript";

const START_SESSION = { name: "Iniciar sessão" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function startDirectSession(page: Page, projectId: string, taskId: string) {
  await page.goto(`/projects/${projectId}/work/${taskId}`);
  await page.getByRole("button", START_SESSION).click();
  await page.getByRole("dialog", START_SESSION).getByRole("button", START_SESSION).click();
  await expect(page.getByRole("dialog", { name: "Terminal" })).toBeVisible();
  await expect(page.getByText("Proposta de critérios.")).toBeVisible(WITHIN_TEN_SECONDS);
}

test("V-14a the operator approves captured direct criteria, implements and completes an approved review", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Revisão direta", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, DIRECT_REVIEW_ROUTE_SCRIPT, "route");
  await writeSessionScript(clone.path, DIRECT_REVIEW_SCRIPT, "review");
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startDirectSession(page, project.id, work.taskId);
  const criteria = page.getByRole("region", { name: "Critérios de aceite" });
  await expect(criteria.getByText(DIRECT_REVIEW_CRITERIA_PATH)).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByText("Implementei os critérios aprovados.")).toHaveCount(0);
  await criteria.getByRole("button", { name: "Aprovar critérios" }).click();
  await expect(page.getByText("Implementei os critérios aprovados.")).toBeVisible(WITHIN_TEN_SECONDS);
  await page.reload();
  await page.getByRole("tab", { name: /^Revisão/ }).click();
  await page.getByRole("button", { name: "Iniciar revisão" }).click();
  const confirmReview = page.getByRole("dialog", { name: /Há 1 sessões abertas neste trabalho/ });
  await confirmReview.getByRole("button", { name: "Iniciar mesmo assim" }).click();
  await expect(page.getByText("Aprovada na rodada 1")).toBeVisible(WITHIN_TEN_SECONDS);
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await terminal.getByRole("tab", { name: /^Execução direta/ }).click();
  await terminal.getByRole("button", { name: "Encerrar" }).click();
  await page.getByRole("dialog", { name: "Encerrar a sessão? O agente para, e a conversa fica só para leitura." }).getByRole("button", { name: "Encerrar sessão" }).click();
  await terminal.getByRole("button", { name: "Fechar" }).click();
  await page.reload();
  const publicationTab = page.getByRole("tab", { name: /^Publicação/ });
  await expect(publicationTab).toBeVisible(WITHIN_TEN_SECONDS);
  await publicationTab.click();
  await expect(page.getByRole("button", { name: "Publicar" })).toBeVisible();
  await expect(page.getByText("Publique depois de uma revisão aprovada")).toHaveCount(0);
  await page.getByRole("tab", { name: /^Revisão/ }).click();
  await page.getByRole("button", { name: "review-001.md" }).click();
  await expect(page.getByRole("heading", { name: "Relatório aprovado" })).toBeVisible();
  await clone.cleanup();
});
