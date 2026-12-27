import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { COMPLETED_TASK_FILES, FIX_BATCH_REVIEW_SCRIPT, fixBatchScript } from "./fixtures/reviewFixBatchScripts";
import { writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_FIFTEEN_SECONDS = { timeout: 15_000 };
const START_REVIEW = { name: "Iniciar revisão" };
const TECH_SPEC_ROUTE = { route: "tech_spec" as const };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function chooseRefactorSonnetLow(dialog: Locator) {
  await dialog.getByRole("button", { name: "Escolher por tipo" }).click();
  const refactor = dialog.getByRole("group", { name: "refactor", exact: true });
  await refactor.getByRole("checkbox", { name: "Seguir o padrão" }).uncheck();
  await refactor.getByLabel("Modelo").selectOption("sonnet");
  await refactor.getByLabel("Esforço").selectOption("low");
}

async function closeTerminal(page: Page) {
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await terminal.getByRole("button", { name: "Voltar ao trabalho" }).click();
  await expect(terminal).toHaveCount(0);
}

type FixRelease = { label: string; batchNumber: number; beforeRelease?: () => Promise<void> };

async function releaseFixSession(page: Page, { label, batchNumber, beforeRelease }: FixRelease) {
  await page.getByRole("button", { name: "Ver terminal · Em andamento" }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await expect(terminal.getByRole("tab", { name: new RegExp(`^Correção da revisão · ${label}`), selected: true })).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await expect(terminal.getByText(`Corrigindo o lote ${batchNumber}.`)).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await beforeRelease?.();
  await terminal.getByRole("textbox", { name: "Mensagem para o Claude" }).fill("Pode seguir.");
  await page.keyboard.press("Control+Enter");
  await expect(terminal.getByText(`Lote ${batchNumber} corrigido.`)).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await closeTerminal(page);
}

test("V-13 the operator chooses refactor by type and the rejected review is fixed batch by batch until approved", async ({ page, seed, workSeed, signInAs }) => {
  test.slow();
  const operator = await seed.operator();
  const project = await seed.project({ label: "Correções por tipo", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator, TECH_SPEC_ROUTE);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, COMPLETED_TASK_FILES);
  await writeSessionScript(clone.path, FIX_BATCH_REVIEW_SCRIPT, "review");
  await writeSessionScript(clone.path, fixBatchScript(1), "review_execute");
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^Revisão/).click();
  await expectStageBarInViewport(page, "A revisão ainda não começou.", START_REVIEW);
  await stageBar(page).getByRole("button", START_REVIEW).click();
  const startDialog = page.getByRole("dialog", START_REVIEW);
  await chooseRefactorSonnetLow(startDialog);
  await startDialog.getByRole("button", START_REVIEW).click();
  await closeTerminal(page);
  await expect(page.getByText("Correções:").locator("xpath=following-sibling::dd")).toHaveText("Padrão Claude Code · Opus · Máximo; refactor Claude Code · Sonnet · Baixo");
  await expect(page.getByText("Rodada 1 · Corrigindo lote 1 de 2 (backend) com Claude Code")).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await releaseFixSession(page, { label: "backend", batchNumber: 1, beforeRelease: () => writeSessionScript(clone.path, fixBatchScript(2), "review_execute") });
  await expect(page.getByText("Rodada 1 · Corrigindo lote 2 de 2 (refactor) com Claude Code")).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await releaseFixSession(page, { label: "refactor", batchNumber: 2 });
  await expect(page.getByText("Aprovada na rodada 2")).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await page.getByRole("list", { name: "Rodadas" }).getByRole("button", { name: /^Rodada 1/ }).click();
  const firstRoundBatches = page.getByRole("list", { name: "Lotes da rodada 1" }).getByRole("listitem");
  await expect(firstRoundBatches).toHaveText([/^Lote 1 · backend.*Concluído/, /^Lote 2 · refactor.*Concluído/]);
  await clone.cleanup();
});
