import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { markTask, pageScroll, taskItem, taskList } from "./fixtures/planSteps";
import { stageTab } from "./fixtures/stageBar";
import { LAYOUT_TASK_FILES } from "./fixtures/stageLayoutSeed";

const PAGE_POSITION = 60;
const WHEEL_STEP = 400;
const BACKDROP = { x: 5, y: 360 };
const LONG_TASK = "09";
const SHORT_TASK = "10";
const LONG_BODY = Array.from({ length: 80 }, (_unused, index) => `Parágrafo ${index + 1} da tarefa.`).join("\n\n");
const FILES = LAYOUT_TASK_FILES.map((file) => (file.path.endsWith(`task_${LONG_TASK}.md`) ? { ...file, content: `${file.content}\n\n${LONG_BODY}\n` } : file));

const dialogOf = (page: Page, number: string) => page.getByRole("dialog", { name: new RegExp(`^${number} — `) });
const closeButton = (page: Page) => page.getByRole("button", { name: "Fechar o artefato" });
const listScroll = (page: Page) => taskList(page).evaluate((element) => element.scrollTop);
const positions = async (page: Page) => [await pageScroll(page), await listScroll(page)];
const topOf = async (page: Page, text: string) => (await page.getByText(text, { exact: true }).boundingBox())!.y;

async function openTask(page: Page, number: string) {
  await taskItem(page, number).getByRole("button").click();
  await expect(dialogOf(page, number).getByRole("article")).toBeVisible();
}

async function expectKeyScrolls(page: Page, key: string) {
  const before = await topOf(page, "Parágrafo 1 da tarefa.");
  await page.keyboard.press(key);
  await expect.poll(() => topOf(page, "Parágrafo 1 da tarefa.")).toBeLessThan(before);
}

async function scrollEverywhere(page: Page) {
  await page.keyboard.press("PageDown");
  await page.keyboard.press("End");
  await page.mouse.move(BACKDROP.x, BACKDROP.y);
  await page.mouse.wheel(0, WHEEL_STEP);
}

test.use({ viewport: { width: 1280, height: 720 } });

test.beforeEach(async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Rolagem", assignedTo: [operator] });
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, FILES);
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^Tarefas/).click();
  await markTask(page, LONG_TASK);
  await page.getByRole("main").evaluate((element, top) => element.scrollTo({ top }), PAGE_POSITION);
  expect(await pageScroll(page)).toBe(PAGE_POSITION);
});

test("CA-09 the scroll keys move a long document and leave the page and the list where they were", async ({ page }) => {
  await taskItem(page, LONG_TASK).scrollIntoViewIfNeeded();
  const before = await positions(page);
  expect(before[1]).toBeGreaterThan(0);
  await openTask(page, LONG_TASK);
  await expectKeyScrolls(page, "ArrowDown");
  await expectKeyScrolls(page, "PageDown");
  await scrollEverywhere(page);
  await expect(page.getByText("Parágrafo 80 da tarefa.", { exact: true })).toBeInViewport();
  await expect(closeButton(page)).toBeInViewport({ ratio: 1 });
  expect(await positions(page)).toEqual(before);
  await closeButton(page).click();
  await expect(taskItem(page, LONG_TASK).getByRole("button")).toBeFocused();
  expect(await positions(page)).toEqual(before);
});

test("CA-09 a short document has nothing to scroll and does not pass it on to the page", async ({ page }) => {
  await taskItem(page, SHORT_TASK).scrollIntoViewIfNeeded();
  const before = await positions(page);
  await openTask(page, SHORT_TASK);
  await scrollEverywhere(page);
  await page.keyboard.press("Escape");
  await expect(dialogOf(page, SHORT_TASK)).toHaveCount(0);
  expect(await positions(page)).toEqual(before);
});
