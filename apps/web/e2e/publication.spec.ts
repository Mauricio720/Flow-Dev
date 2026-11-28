import { access } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { addPublishedWorktree, commitBase, createGitRepository } from "./fixtures/gitRepository";
import { PUBLICATION_SESSION_TEXT, PUBLISHED_COMMIT, PUBLISHED_PULL_NUMBER, publicationScript } from "./fixtures/publicationScripts";
import { seedApprovedReviewCycle } from "./fixtures/reviewCycleSeed";
import { writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const PUBLICATION_TAB = { name: /^Publicação/ };
const PUBLISH_BUTTON = { name: "Publicar", exact: true };
const ISSUE_NUMBER = 42;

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
  const worktree = await addPublishedWorktree(clone, ISSUE_NUMBER);
  const work = await workSeed.approvedWork(project, operator, { worktree: "worktree", issueNumber: ISSUE_NUMBER });
  await seedApprovedReviewCycle(db, { taskId: work.taskId, projectId: project.id }, operator);
  await writeSessionScript(worktree.path, publicationScript(project.repository));
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await page.getByRole("tab", PUBLICATION_TAB).click();
  await expect(page.getByRole("tab", PUBLICATION_TAB)).toContainText("Aguardando você");
  await expect(page.getByText(worktree.branch, { exact: true })).toBeVisible();
  await expect(page.getByText(`Fecha a Issue #${ISSUE_NUMBER}`)).toBeVisible();
  await page.getByLabel("Base do PR").fill("published-base");
  await page.getByRole("button", PUBLISH_BUTTON).click();
  await expect(page.getByText(PUBLICATION_SESSION_TEXT)).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("dialog", { name: "Terminal" }).getByRole("button", { name: "Fechar" }).click();
  await expect(page.getByText("Publicado", { exact: true })).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByRole("link", { name: `PR #${PUBLISHED_PULL_NUMBER}` })).toHaveAttribute("href", `https://github.com/${project.repository}/pull/${PUBLISHED_PULL_NUMBER}`);
  await expect(page.getByText(PUBLISHED_COMMIT)).toBeVisible();
  await expect(page.getByRole("button", { name: "Publicar de novo" })).toBeVisible();
  await page.getByRole("button", { name: "Remover worktree" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remover" }).click();
  await expect(page.getByText("Worktree removido", { exact: true })).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByRole("button", { name: "Publicar de novo" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remover worktree" })).toHaveCount(0);
  await expect(access(worktree.path)).rejects.toThrow();
  await page.getByRole("tab", { name: /^Planejamento/ }).click();
  await expect(page.getByRole("button", { name: "Iniciar sessão" })).toHaveCount(0);
  await clone.cleanup();
});
