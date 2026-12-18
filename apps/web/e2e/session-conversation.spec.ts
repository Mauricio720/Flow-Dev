import { expect, test } from "./fixtures";
import { answerQuestions, linkClone, startSession } from "./fixtures/conversationSteps";
import { createGitRepository } from "./fixtures/gitRepository";
import { FIRST_TOKENS_ANSWER, SECOND_TOKENS_ANSWER, TOKENS_SCRIPT } from "./fixtures/tokenScripts";
import { LONG_CLOSING, LONG_CONVERSATION_SCRIPT, LONG_OPENING } from "./fixtures/longConversationScript";
import { CHECKS_QUESTION, JOURNEY_SCRIPT, VISIBILITY_QUESTION, writeSessionScript } from "./fixtures/sessionScript";

const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const WITHIN_FIVE_SECONDS = { timeout: 5_000 };

test("V-30a the operator starts, answers the questions, approves a command, sends a message and ends the session", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Sessão", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, JOURNEY_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startSession(page, { projectId: project.id, taskId: work.taskId });
  await answerQuestions(page);
  await expect(page.getByText("Rodar comando:")).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByText(/^pnpm test\s/)).toBeVisible();
  await page.getByRole("button", { name: "Permitir", exact: true }).click();
  await expect(page.getByText("Aguardando você").first()).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("textbox", { name: "Mensagem para o Claude" }).fill("Rode também o lint");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByText("Lint rodado.")).toBeVisible(WITHIN_TEN_SECONDS);
  await page.getByRole("button", { name: "Encerrar", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Encerrar sessão" }).click();
  await expect(page.getByText("Encerrada").first()).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByRole("textbox", { name: "Mensagem para o Claude" })).toHaveCount(0);
  await clone.cleanup();
});

test("V-30b another person with access to the project sees the conversation and the answered questions without field or buttons", async ({ page, browser, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const colleague = await seed.user({ repositoryAccess: true });
  const project = await seed.project({ label: "Leitura", assignedTo: [operator, colleague] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, JOURNEY_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startSession(page, { projectId: project.id, taskId: work.taskId });
  await answerQuestions(page);
  await expect(page.getByText("Rodar comando:")).toBeVisible(WITHIN_TEN_SECONDS);
  const other = await (await browser.newContext()).newPage();
  await signInAs(other, colleague);
  await other.goto(`/projects/${project.id}/work/${work.taskId}`);
  await other.getByRole("button", { name: /^Ver terminal/ }).click();
  await expect(other.getByText("Vou começar pela análise.")).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(other.getByText("Só quem abriu a sessão, enquanto for a operadora, pode responder.")).toBeVisible();
  await expect(other.getByRole("textbox")).toHaveCount(0);
  await expect(other.getByRole("button", { name: "Permitir", exact: true })).toHaveCount(0);
  await expect(other.getByRole("button", { name: "Interromper" })).toHaveCount(0);
  await other.context().close();
  await clone.cleanup();
});

test("V-14a V-14b the session dialog shows the tokens and grows them after another response", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Tokens", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator, { route: "prd" });
  await writeSessionScript(clone.path, TOKENS_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startSession(page, { projectId: project.id, taskId: work.taskId }, FIRST_TOKENS_ANSWER);
  await expect(page.getByText("Tokens · 262.600 no total")).toBeVisible(WITHIN_FIVE_SECONDS);
  await expect(page.getByText("Entrada 1.200 · Cache 258.000 · Saída 3.400")).toBeVisible();
  await page.getByRole("textbox", { name: "Mensagem para o Claude" }).fill("Continue");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByText(SECOND_TOKENS_ANSWER)).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByText("Tokens · 517.200 no total")).toBeVisible(WITHIN_FIVE_SECONDS);
  await expect(page.getByText("Entrada 2.400 · Cache 508.000 · Saída 6.800")).toBeVisible();
  await clone.cleanup();
});

test("CA-01 CA-04 CA-06 a long conversation opens at the latest message and the questions are answered through tabs", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Conversa longa", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, LONG_CONVERSATION_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startSession(page, { projectId: project.id, taskId: work.taskId }, LONG_OPENING);
  await expect(page.getByRole("button", { name: "Enviar respostas" })).toBeInViewport(WITHIN_TEN_SECONDS);
  await expect(page.getByRole("tab", { name: /Visibilidade, sem resposta/ })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("textbox", { name: "Mensagem para o Claude" })).toBeInViewport();
  await expect(page.getByText(LONG_OPENING)).not.toBeInViewport();
  await page.getByRole("group", { name: VISIBILITY_QUESTION }).getByRole("radio", { name: /Só membros/ }).click();
  await expect(page.getByRole("tab", { name: /Verificações, sem resposta/ })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("group", { name: CHECKS_QUESTION }).getByRole("checkbox", { name: /lint/ }).check();
  await page.getByRole("button", { name: "Enviar respostas" }).click();
  await expect(page.getByText(LONG_CLOSING)).toBeInViewport(WITHIN_TEN_SECONDS);
  await clone.cleanup();
});
