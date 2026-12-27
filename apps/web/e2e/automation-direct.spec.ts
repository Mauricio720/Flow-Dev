import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { OPEN_REGRESSION_SCRIPT } from "./fixtures/automationScripts";
import { DIRECT_REVIEW_CRITERIA_PATH, DIRECT_REVIEW_ROUTE_SCRIPT, EXECUTION_REVIEW_SCRIPT } from "./fixtures/directExecutionReviewScripts";
import { commitBase, createGitRepository } from "./fixtures/gitRepository";
import { seedVerifiedClone } from "./fixtures/qaCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_FIFTEEN_SECONDS = { timeout: 15_000 };
const START_SESSION = { name: "Iniciar sessão" };
const APPROVE_AND_AUTOMATE = { name: "Aprovar e automatizar" };
const APPROVED_ROUND_STEPS = 4;

async function startDirectSession(page: Page, projectId: string, taskId: string) {
  await page.goto(`/projects/${projectId}/work/${taskId}`);
  await page.getByRole("button", START_SESSION).click();
  const launch = page.getByRole("dialog", START_SESSION);
  await launch.getByRole("group", { name: "Revisão da execução" }).getByRole("radio", { name: "Outro modelo" }).check();
  await launch.getByRole("button", START_SESSION).click();
  await expect(page.getByText("Proposta de critérios.")).toBeVisible(WITHIN_FIFTEEN_SECONDS);
}

test("V-15 the operator approves the criteria with automation and the regression starts after the execution review", async ({ page, seed, workSeed, signInAs, db }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Automação direta", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  commitBase(clone.path);
  const work = await workSeed.approvedWork(project, operator);
  await seedVerifiedClone(db, { project, operator, path: clone.path });
  await writeSessionScript(clone.path, DIRECT_REVIEW_ROUTE_SCRIPT, "route");
  await writeSessionScript(clone.path, EXECUTION_REVIEW_SCRIPT.slice(APPROVED_ROUND_STEPS), "execution_review");
  await writeSessionScript(clone.path, OPEN_REGRESSION_SCRIPT, "regression");
  await signInAs(page, operator);
  await startDirectSession(page, project.id, work.taskId);
  const criteria = page.getByRole("region", { name: "Critérios de aceite" });
  await expect(criteria.getByText(DIRECT_REVIEW_CRITERIA_PATH)).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await criteria.getByRole("button", APPROVE_AND_AUTOMATE).click();
  await page.getByRole("dialog", APPROVE_AND_AUTOMATE).getByRole("button", APPROVE_AND_AUTOMATE).click();
  await expect(page.getByRole("dialog", APPROVE_AND_AUTOMATE)).toHaveCount(0);
  await page.getByRole("dialog", { name: "Terminal" }).getByRole("button", { name: "Voltar ao trabalho" }).click();
  const banner = page.getByRole("region", { name: "Automação", exact: true });
  await expect(banner.getByText("Automação em andamento · Execução")).toBeVisible();
  await expect(banner.getByText("Automação em andamento · Regressão")).toBeVisible(WITHIN_FIFTEEN_SECONDS);
  await clone.cleanup();
});
