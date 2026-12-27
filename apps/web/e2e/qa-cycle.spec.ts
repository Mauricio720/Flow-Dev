import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { EXECUTION_MESSAGE, FIRST_BUG, FIRST_SUMMARY, PLAN_FLOWCHART_LABEL, QA_EXECUTE_SCRIPT, QA_SCRIPT, RETEST_RESULT, SCREENSHOT_ALT } from "./fixtures/qaCycleScripts";
import { seedReviewedWork, seedVerifiedClone } from "./fixtures/qaCycleSeed";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_THIRTY_SECONDS = { timeout: 30_000 };
const TALL_VIEWPORT = { width: 1280, height: 2400 };
const AGENT_CHOICE = "Claude Code · Opus · Médio";
const START_QA = { name: "Iniciar QA" };

async function startQa(page: Page, work: { projectId: string; taskId: string }) {
  await page.goto(`/projects/${work.projectId}/work/${work.taskId}`);
  await stageTab(page, /^QA/).click();
  await expectStageBarInViewport(page, "O QA ainda não começou.", START_QA);
  await stageBar(page).getByRole("button", START_QA).click();
  await page.getByRole("dialog", START_QA).getByRole("button", START_QA).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await expect(terminal).toBeVisible(WITHIN_THIRTY_SECONDS);
  await terminal.getByRole("button", { name: "Voltar ao trabalho" }).click();
}

const openFullReport = (report: Locator) => report.getByText("Ver relatório completo").click();

async function expectLoadedImage(page: Page) {
  const image = page.getByRole("img", { name: SCREENSHOT_ALT });
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth), WITHIN_THIRTY_SECONDS).toBeGreaterThan(0);
}

async function expectRejectedRound(page: Page, report: Locator) {
  await expect(page.getByRole("list", { name: "Rodadas" }).getByText("Reprovada")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(report.getByText("1 bug nesta rodada · 1 aberto")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(report.getByRole("region", { name: "Resumo", exact: true })).toContainText(FIRST_SUMMARY);
  await openFullReport(report);
  await expect(report.getByText(FIRST_BUG)).toBeVisible();
  await expectLoadedImage(page);
}

async function tellExecutionToFix(page: Page) {
  await stageBar(page).getByRole("button", { name: /^Ver terminal/ }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  const message = terminal.getByRole("textbox", { name: "Mensagem para o Claude" });
  await expect(message).toBeVisible(WITHIN_THIRTY_SECONDS);
  await message.fill(EXECUTION_MESSAGE);
  await page.keyboard.press("Control+Enter");
  await terminal.getByRole("button", { name: "Voltar ao trabalho" }).click();
}

test("V-11b the operator starts QA, reads the plan and the rejected round with its capture, and the retest approves in round 2", async ({ page, seed, workSeed, signInAs, db }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "QA", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await seedReviewedWork({ workSeed, db, project, operator });
  await seedVerifiedClone(db, { project, operator, path: clone.path });
  await writeSessionScript(clone.path, QA_SCRIPT, "qa");
  await writeSessionScript(clone.path, QA_EXECUTE_SCRIPT, "qa_execute");
  await page.setViewportSize(TALL_VIEWPORT);
  await signInAs(page, operator);
  await startQa(page, { projectId: project.id, taskId: work.taskId });
  const report = page.getByRole("article", { name: "Relatório" });
  await expectRejectedRound(page, report);
  await page.getByRole("tab", { name: "Plano de QA", exact: true }).click();
  const flowchart = page.getByRole("region", { name: "Plano" }).getByRole("img", { name: PLAN_FLOWCHART_LABEL });
  await expect(flowchart.locator("svg")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(flowchart).toContainText("Abrir a tela");
  await page.getByRole("tab", { name: "Rodadas", exact: true }).click();
  await expect(page.getByText(`Rodada 1 · Executando com ${AGENT_CHOICE}`)).toBeVisible(WITHIN_THIRTY_SECONDS);
  await tellExecutionToFix(page);
  await expect(page.getByText("Aprovado na rodada 2")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(report.getByRole("heading", { name: "Aprovada", exact: true })).toBeVisible(WITHIN_THIRTY_SECONDS);
  await openFullReport(report);
  await expect(report.getByText(RETEST_RESULT)).toBeVisible();
  await expect(page.getByRole("list", { name: "Rodadas" }).getByText("Aprovada", { exact: true })).toBeVisible();
  await clone.cleanup();
});
