import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { ASK_THEN_COMPLETE_01, COMPLETE_02, RUN_QUESTION } from "./fixtures/planRunScripts";
import { markTask, moveTasks, planRegion, sessionCard, taskItem } from "./fixtures/planSteps";
import { writeSessionScript } from "./fixtures/sessionScript";
import { LAYOUT_TASK_FILES } from "./fixtures/stageLayoutSeed";
import { MANIFEST, TASKS_FOLDER, taskFile } from "./fixtures/taskPlanScripts";

const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const TALL_VIEWPORT = { width: 1280, height: 2000 };
const OPENING_HEADLINE = "2 tarefas · 0 concluídas · 0 de 4 mini-tarefas";
const SESSION_LIST_REFRESH = { timeout: 20_000 };
const V10_TIMEOUT_MS = 60_000;
const NEXT_SESSION_DEADLINE = { timeout: 15_000 };
const TASK_FILES = [{ path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST }, { path: `${TASKS_FOLDER}/task_01.md`, content: taskFile("01", "pending", false) }, { path: `${TASKS_FOLDER}/task_02.md`, content: taskFile("02", "pending", false) }];

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

async function buildPlan(page: Page) {
  const plan = planRegion(page);
  await plan.getByRole("button", { name: "Nova sessão" }).click();
  await plan.getByRole("button", { name: "Nova sessão" }).click();
  await taskItem(page, "01").dragTo(sessionCard(page, 1).getByRole("heading"));
  await expect(sessionCard(page, 1).getByText("Tarefa 01")).toBeVisible();
  await moveTasks(page, ["02"], /^Sessão 2/);
  await expect(sessionCard(page, 2).getByText("Tarefa 02")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sem sessão 0" })).toBeVisible();
  await stageBar(page).getByRole("button", { name: "Salvar" }).click();
}

async function answerFirstSession(page: Page, swapScript: () => Promise<void>) {
  await page.getByRole("listitem", { name: "Sessão 1" }).getByRole("button", { name: "Ver terminal" }).click();
  const question = page.getByRole("group", { name: RUN_QUESTION });
  await expect(question).toBeVisible(SESSION_LIST_REFRESH);
  await swapScript();
  await question.getByRole("radio", { name: /Sim/ }).check();
  await page.getByRole("button", { name: "Enviar respostas" }).click();
}

test("V-10 the operator builds two mold sessions, runs the plan and the second session starts by itself", async ({ page, seed, workSeed, signInAs, db }) => {
  test.setTimeout(V10_TIMEOUT_MS);
  const operator = await seed.operator();
  const project = await seed.project({ label: "Execução", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, TASK_FILES);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await writeSessionScript(clone.path, ASK_THEN_COMPLETE_01);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^Tarefas/).click();
  await expectStageBarInViewport(page, OPENING_HEADLINE);
  await page.setViewportSize(TALL_VIEWPORT);
  await buildPlan(page);
  const run = stageBar(page);
  await expectStageBarInViewport(page, OPENING_HEADLINE, { name: "Executar o plano" });
  await run.getByRole("button", { name: "Executar o plano" }).click();
  await expect(run.getByText("Executando · Sessão 1")).toBeVisible(WITHIN_TEN_SECONDS);
  await answerFirstSession(page, () => writeSessionScript(clone.path, COMPLETE_02));
  await expect(run.getByText("Plano concluído")).toBeVisible(NEXT_SESSION_DEADLINE);
  const opened = await db`select item.position from task_terminal_sessions session join task_session_plan_items item on item.id = session.plan_item_id where session.task_id = ${work.taskId} order by session.opened_at`;
  expect(opened.map((row) => row.position)).toEqual([1, 2]);
  await clone.cleanup();
});

test("CA-05 and CA-06 three marked tasks are dragged together to a session, and others move by the menu", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Montagem", assignedTo: [operator] });
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, LAYOUT_TASK_FILES);
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^Tarefas/).click();
  await planRegion(page).getByRole("button", { name: "Nova sessão" }).click();
  for (const number of ["01", "02", "03"]) await markTask(page, number);
  await taskItem(page, "02").dragTo(sessionCard(page, 1).getByRole("heading"));
  for (const number of ["01", "02", "03"]) await expect(sessionCard(page, 1).getByText(`Tarefa ${number}`)).toBeVisible();
  await moveTasks(page, ["04", "05"], /^Nova sessão$/);
  await expect(sessionCard(page, 2).getByRole("listitem")).toHaveCount(2);
  await stageBar(page).getByRole("button", { name: "Salvar" }).click();
  await expectStageBarInViewport(page, "12 tarefas · 0 concluídas · 0 de 24 mini-tarefas", { name: "Executar o plano" });
  await page.reload();
  await expect(sessionCard(page, 1).getByRole("listitem")).toHaveCount(3);
  await expect(taskItem(page, "05").getByText("Sessão 2")).toBeVisible();
});
