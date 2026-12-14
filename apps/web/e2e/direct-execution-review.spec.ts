import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { DIRECT_REVIEW_ROUTE_SCRIPT, DIRECT_REVIEW_SCRIPT, DIRECT_REVIEW_CRITERIA_PATH, writeSessionScript } from "./fixtures/sessionScript";

const START_SESSION = { name: "Iniciar sessão" };
const START_REVIEW = { name: "Iniciar revisão" };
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
  await expect(page.getByRole("dialog", { name: "Terminal" }).getByText("Encerrada").first()).toBeVisible(WITHIN_TEN_SECONDS);
  await page.reload();
  await stageTab(page, /^Revisão/).click();
  await expectStageBarInViewport(page, "A revisão ainda não começou.", START_REVIEW);
  await stageBar(page).getByRole("button", START_REVIEW).click();
  await page.getByRole("dialog", START_REVIEW).getByRole("button", START_REVIEW).click();
  await expect(page.getByText("Aprovada na rodada 1")).toBeVisible(WITHIN_TEN_SECONDS);
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await expect(terminal.getByRole("tab", { name: /^Execução direta.*Encerrada$/ })).toBeVisible();
  await terminal.getByRole("button", { name: "Fechar" }).click();
  await stageBar(page).getByRole("button", { name: "Aceitar revisão" }).click();
  await expect(stageBar(page).getByText("Revisão aceita na rodada 1")).toBeVisible(WITHIN_TEN_SECONDS);
  await page.reload();
  const publicationTab = page.getByRole("tab", { name: /^Publicação/ });
  await expect(publicationTab).toBeVisible(WITHIN_TEN_SECONDS);
  await publicationTab.click();
  await expect(page.getByRole("button", { name: "Publicar" })).toBeVisible();
  await expect(page.getByText("Publique depois de uma revisão aprovada")).toHaveCount(0);
  await stageTab(page, /^Revisão/).click();
  await page.getByRole("tab", { name: "Rodadas", exact: true }).click();
  const round = page.getByRole("article", { name: "Rodada da revisão" });
  await expect(round.getByRole("heading", { name: "Aprovada" })).toBeVisible();
  await expect(round.getByText("Os critérios aprovados foram atendidos.").first()).toBeVisible();
  await expect(round.getByText("Menor 1")).toBeVisible();
  const findings = round.getByRole("list", { name: "Achados" });
  await findings.getByText("Nome pouco claro no cartão").click();
  await expect(findings.getByText("o nome não diz o que o cartão mostra.")).toBeVisible();
  await expect(page.getByRole("button", { name: "review-001.md" })).toHaveCount(0);
  await round.getByText("Ver relatório completo").click();
  await expect(round.getByRole("heading", { name: "Relatório aprovado" })).toBeVisible();
  await clone.cleanup();
});
