import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { CONFLICT_FILE, FIRST_RESOLUTION, SECOND_RESOLUTION, approvedRegressionScript, integrationScript, loginFile } from "./fixtures/baseConflictScripts";
import { expectRefusedPublication, expectResolvedRound, publish, rerunRegression, reloadAfterSessionsEnd, startRegressionAndAllowResolution } from "./fixtures/baseConflictSteps";
import { addPublishedWorktree, advanceBase, commitFile, createGitRepository, currentBranch, publishBase } from "./fixtures/gitRepository";
import { PUBLISHED_PULL_NUMBER, publicationScript } from "./fixtures/publicationScripts";
import { seedAcceptedReviewCycle } from "./fixtures/reviewCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";
import { stageBar } from "./fixtures/stageBar";
import { MANIFEST, TASKS_FOLDER, taskFile } from "./fixtures/taskPlanScripts";

const WITHIN_THIRTY_SECONDS = { timeout: 30_000 };
const ISSUE_NUMBER = 42;
const COMPLETED_TASK_FILES = [
  { path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST },
  { path: `${TASKS_FOLDER}/task_01.md`, content: taskFile("01", "completed", true) },
  { path: `${TASKS_FOLDER}/task_02.md`, content: taskFile("02", "completed", true) },
];

async function conflictingRepository(slug: string) {
  const clone = await createGitRepository(slug);
  await commitFile(clone, CONFLICT_FILE, loginFile("Entar"));
  publishBase(clone);
  const worktree = await addPublishedWorktree(clone, ISSUE_NUMBER);
  await writeFile(join(worktree.path, CONFLICT_FILE), loginFile("Entrar"));
  await advanceBase(clone, CONFLICT_FILE, loginFile("Acessar"));
  return { clone, worktree, base: currentBranch(clone) };
}

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

test("V-12 a base conflict is resolved before the Regression, refuses the publication when it returns and is published after another round", async ({ page, seed, workSeed, signInAs, db }) => {
  test.slow();
  const operator = await seed.operator();
  const project = await seed.project({ label: "Conflito com a base", assignedTo: [operator] });
  const { clone, worktree, base } = await conflictingRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator, { worktree: "worktree", issueNumber: ISSUE_NUMBER });
  const scope = { taskId: work.taskId, projectId: project.id };
  await workSeed.taskSet(scope, COMPLETED_TASK_FILES);
  await seedAcceptedReviewCycle(db, scope, operator);
  await writeSessionScript(worktree.path, integrationScript(FIRST_RESOLUTION, { waitsForMessage: true }), "regression_execute");
  await writeSessionScript(worktree.path, approvedRegressionScript(FIRST_RESOLUTION.run), "regression");
  await writeSessionScript(worktree.path, publicationScript(project.repository));
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await startRegressionAndAllowResolution(page);
  await reloadAfterSessionsEnd(page, db, work.taskId);
  await expectResolvedRound(page, base, FIRST_RESOLUTION.reason);
  await advanceBase(clone, CONFLICT_FILE, loginFile("Iniciar sessão"));
  await writeSessionScript(worktree.path, integrationScript(SECOND_RESOLUTION), "regression_execute");
  await writeSessionScript(worktree.path, approvedRegressionScript(SECOND_RESOLUTION.run), "regression");
  await publish(page);
  await expectRefusedPublication(page, base);
  await rerunRegression(page);
  await reloadAfterSessionsEnd(page, db, work.taskId);
  await expectResolvedRound(page, base, SECOND_RESOLUTION.reason);
  await publish(page);
  await expect(stageBar(page).getByRole("link", { name: `PR #${PUBLISHED_PULL_NUMBER}` })).toBeVisible(WITHIN_THIRTY_SECONDS);
  await clone.cleanup();
});
