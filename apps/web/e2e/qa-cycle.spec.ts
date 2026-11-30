import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { EXECUTION_MESSAGE, FIRST_BUG, PLAN_FLOWCHART_LABEL, QA_EXECUTE_SCRIPT, QA_SCRIPT, RETEST_RESULT, SCREENSHOT_ALT } from "./fixtures/qaCycleScripts";
import { seedReviewedWork, seedVerifiedClone } from "./fixtures/qaCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_THIRTY_SECONDS = { timeout: 30_000 };
const TALL_VIEWPORT = { width: 1280, height: 2400 };
const AGENT_CHOICE = "Claude Code · Opus · Médio";

async function startQa(page: Page, work: { projectId: string; taskId: string }) {
  await page.goto(`/projects/${work.projectId}/work/${work.taskId}`);
  await page.getByRole("tab", { name: /^QA/ }).click();
  await page.getByRole("button", { name: "Iniciar QA" }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await expect(terminal).toBeVisible(WITHIN_THIRTY_SECONDS);
  await terminal.getByRole("button", { name: "Fechar" }).click();
}

async function expectLoadedImage(page: Page) {
  const image = page.getByRole("img", { name: SCREENSHOT_ALT });
  await image.scrollIntoViewIfNeeded();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth), WITHIN_THIRTY_SECONDS).toBeGreaterThan(0);
}

async function tellExecutionToFix(page: Page) {
  await page.getByRole("button", { name: /^Ver terminal/ }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  const message = terminal.getByRole("textbox", { name: "Mensagem para o Claude" });
  await expect(message).toBeVisible(WITHIN_THIRTY_SECONDS);
  await message.fill(EXECUTION_MESSAGE);
  await page.keyboard.press("Control+Enter");
  await terminal.getByRole("button", { name: "Fechar" }).click();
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
  const plan = page.getByRole("region", { name: "Plano" });
  const flowchart = plan.getByRole("img", { name: PLAN_FLOWCHART_LABEL });
  await expect(flowchart.locator("svg")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(flowchart).toContainText("Abrir a tela");
  await expect(page.getByRole("list", { name: "Rodadas" }).getByText("Reprovada")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(page.getByText(FIRST_BUG)).toBeVisible();
  await expectLoadedImage(page);
  await expect(page.getByText(`Rodada 1 · Executando com ${AGENT_CHOICE}`)).toBeVisible(WITHIN_THIRTY_SECONDS);
  await tellExecutionToFix(page);
  await expect(page.getByText("Aprovado na rodada 2")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await expect(page.getByText(RETEST_RESULT)).toBeVisible();
  await expect(page.getByRole("list", { name: "Rodadas" }).getByText("Aprovada", { exact: true })).toBeVisible();
  await clone.cleanup();
});
