import { access } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { addPublishedWorktree, commitBase, createGitRepository, publishBase } from "./fixtures/gitRepository";
import { PUBLICATION_SESSION_TEXT, PUBLISHED_COMMIT, PUBLISHED_PULL_NUMBER, publicationScript } from "./fixtures/publicationScripts";
import { seedApprovedRegression } from "./fixtures/regressionCycleSeed";
import { seedAcceptedReviewCycle } from "./fixtures/reviewCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";

const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const PUBLICATION_TAB = { name: /^Publicação/ };
const PUBLISH_BUTTON = { name: "Publicar", exact: true };
const ISSUE_NUMBER = 42;
const PUBLISH_BASE = "published-base";

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

test("V-12 the operator publishes the approved work, sees the PR and removes the worktree", async ({ page, seed, workSeed, signInAs, db }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Publicação", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  commitBase(clone.path);
  publishBase(clone, PUBLISH_BASE);
  const worktree = await addPublishedWorktree(clone, ISSUE_NUMBER);
  const work = await workSeed.approvedWork(project, operator, { worktree: "worktree", issueNumber: ISSUE_NUMBER });
  await seedAcceptedReviewCycle(db, { taskId: work.taskId, projectId: project.id }, operator);
  await seedApprovedRegression(db, { work: { taskId: work.taskId, projectId: project.id }, operator, folder: worktree.path });
  await writeSessionScript(worktree.path, publicationScript(project.repository));
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, PUBLICATION_TAB.name).click();
  await expect(stageTab(page, PUBLICATION_TAB.name)).toContainText("Aguardando você");
  await expectStageBarInViewport(page, "Ainda não publicado", PUBLISH_BUTTON);
  await expect(page.getByText(worktree.branch, { exact: true })).toBeVisible();
  await expect(page.getByText(`Fecha a Issue #${ISSUE_NUMBER}`)).toBeVisible();
  await stageBar(page).getByRole("button", PUBLISH_BUTTON).click();
  const publishDialog = page.getByRole("dialog", PUBLISH_BUTTON);
  await publishDialog.getByLabel("Base do PR").fill(PUBLISH_BASE);
  await publishDialog.getByRole("button", PUBLISH_BUTTON).click();
  await expect(page.getByText(PUBLICATION_SESSION_TEXT)).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("dialog", { name: "Terminal" }).getByRole("button", { name: "Voltar ao trabalho" }).click();
  await expectStageBarInViewport(page, "Worktree removido");
  await expect(stageBar(page).getByRole("link", { name: `PR #${PUBLISHED_PULL_NUMBER}` })).toHaveAttribute("href", `https://github.com/${project.repository}/pull/${PUBLISHED_PULL_NUMBER}`);
  await expect(page.getByText(PUBLISHED_COMMIT)).toBeVisible();
  await expect(stageBar(page).getByRole("button")).toHaveCount(0);
  await expect(access(worktree.path)).rejects.toThrow();
  const time = page.getByRole("region", { name: "Tempo de execução" });
  await expect(time.getByText(/^(\d+ h( \d+ min)?|\d+ min|menos de 1 min)$/).first()).toBeVisible();
  await expect(time.getByRole("term").filter({ hasText: "Publicação" })).toBeVisible();
  await stageTab(page, /^Planejamento/).click();
  await expect(page.getByRole("button", { name: "Iniciar sessão" })).toHaveCount(0);
  await clone.cleanup();
});
