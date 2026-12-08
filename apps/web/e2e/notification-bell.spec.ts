import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { BUTTON_TEXT_QUESTION, INBOX_QUESTION_SCRIPT, INBOX_SESSION_CLOSING, writeSessionScript } from "./fixtures/sessionScript";

const START = { name: "Iniciar sessão" };
const WITHIN_TWENTY_SECONDS = { timeout: 20_000 };
const ONE_UNREAD = { name: "Notificações, 1 não lida" };
const NONE_UNREAD = { name: "Notificações, 0 não lidas" };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function startAskingSession(page: Page, work: { projectId: string; taskId: string }) {
  await page.goto(`/projects/${work.projectId}/work/${work.taskId}`);
  await page.getByRole("button", START).click();
  await page.getByRole("dialog", START).getByRole("button", START).click();
  await expect(page.getByRole("group", { name: BUTTON_TEXT_QUESTION })).toBeVisible(WITHIN_TWENTY_SECONDS);
}

async function answerOnTheWorkScreen(page: Page) {
  await page.getByRole("button", { name: /^Ver terminal/ }).first().click();
  await page.getByRole("group", { name: BUTTON_TEXT_QUESTION }).getByRole("radio", { name: /Entrar/ }).check();
  await page.getByRole("button", { name: "Enviar respostas" }).click();
  await expect(page.getByText(INBOX_SESSION_CLOSING, { exact: true })).toBeVisible(WITHIN_TWENTY_SECONDS);
}

test("V-14 a question reaches the bell, opens the work, counts as read and shows as resolved once answered", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Sino", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator, { route: "tech_spec" });
  await writeSessionScript(clone.path, INBOX_QUESTION_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startAskingSession(page, { projectId: project.id, taskId: work.taskId });
  await page.goto(`/projects/${project.id}`);
  await expect(page.getByRole("button", ONE_UNREAD)).toHaveText("1", WITHIN_TWENTY_SECONDS);
  await page.getByRole("button", ONE_UNREAD).click();
  const item = page.getByRole("button", { name: new RegExp(`#${work.issueNumber} Trocar Entar por Entrar: o agente fez uma pergunta`) });
  await expect(item).toContainText(project.name);
  await item.click();
  await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/work/${work.taskId}$`));
  await expect(page.getByRole("button", NONE_UNREAD)).toHaveText("0", WITHIN_TWENTY_SECONDS);
  await answerOnTheWorkScreen(page);
  await page.goto(`/projects/${project.id}`);
  await expect(async () => {
    await page.keyboard.press("Escape");
    await page.getByRole("button", NONE_UNREAD).click();
    await expect(item).toContainText("Resolvido", { timeout: 2_000 });
  }).toPass(WITHIN_TWENTY_SECONDS);
  await clone.cleanup();
});
