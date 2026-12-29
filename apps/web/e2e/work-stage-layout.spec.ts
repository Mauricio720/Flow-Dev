import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import type { ProjectSeed, SeededUser } from "./fixtures/seed";
import { commitBase, createGitRepository } from "./fixtures/gitRepository";
import { ACCEPTANCE_SIZES } from "./fixtures/layoutChecks";
import { markTask, moveTasks, sessionCard, taskList } from "./fixtures/planSteps";
import { seedApprovedRegression } from "./fixtures/regressionCycleSeed";
import { seedAcceptedReviewCycle } from "./fixtures/reviewCycleSeed";
import { expectStageBarInViewport, stageBar, stageTab } from "./fixtures/stageBar";
import { LAYOUT_SESSION_COUNT, LAYOUT_TASKS_PER_SESSION, LAYOUT_TASK_FILES } from "./fixtures/stageLayoutSeed";
import type { WorkSeed } from "./fixtures/workSeed";

const DESKTOP = { width: 1280, height: 720 };
const MOBILE = { width: 390, height: 844 };
const MAX_FIXED_AREA_SHARE = 0.35;
const REVIEW_HEADLINE = "Revisar a rota e aprovar o planejamento";
const APPROVE = { name: "Aprovar planejamento" };
const STAGE_LIST = { name: "Etapas do trabalho" };
const FIXED_AREA_TEST_ID = "stage-fixed-area";

type Viewport = { width: number; height: number };
type Seeds = { seed: ProjectSeed; workSeed: WorkSeed; signInAs: (page: Page, user: SeededUser) => Promise<void> };

async function openWork(page: Page, input: { seeds: Seeds; planning: "approved" | "review"; withTasks: boolean }) {
  const { seed, workSeed, signInAs } = input.seeds;
  const operator = await seed.operator();
  const project = await seed.project({ label: "Layout", assignedTo: [operator] });
  const work = await workSeed.approvedWork(project, operator, { planning: input.planning });
  if (input.withTasks) await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, LAYOUT_TASK_FILES);
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
}

async function expectFixedAreaFits(page: Page, viewport: Viewport) {
  const box = await page.getByTestId(FIXED_AREA_TEST_ID).boundingBox();
  expect(box!.height).toBeLessThanOrEqual(viewport.height * MAX_FIXED_AREA_SHARE);
}

async function expectPlanningBarInViewport(page: Page, viewport: Viewport) {
  await expect(page.getByRole("tablist", STAGE_LIST)).toBeInViewport();
  await expectStageBarInViewport(page, REVIEW_HEADLINE, APPROVE);
  await expectFixedAreaFits(page, viewport);
  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(viewport.width);
}

const tasksOfSession = (session: number) => Array.from({ length: LAYOUT_TASKS_PER_SESSION }, (_unused, offset) => String((session - 1) * LAYOUT_TASKS_PER_SESSION + offset + 1).padStart(2, "0"));

async function fillFourSessions(page: Page) {
  for (let session = 1; session <= LAYOUT_SESSION_COUNT; session += 1) await moveTasks(page, tasksOfSession(session), /^Nova sessão$/);
}

async function expectDialogOverFixedArea(page: Page, viewport: Viewport) {
  await taskList(page).getByRole("button").first().click();
  const dialog = page.getByRole("dialog", { name: /^01 — / });
  expect(await dialog.boundingBox()).toMatchObject({ x: 0, y: 0, width: viewport.width });
  const tablist = (await page.getByRole("tablist", STAGE_LIST).boundingBox())!;
  const center = { x: tablist.x + tablist.width / 2, y: tablist.y + tablist.height / 2 };
  expect(await dialog.evaluate((element, point) => element.contains(document.elementFromPoint(point.x, point.y)), center)).toBe(true);
}

async function expectTasksBesideLastSession(page: Page) {
  const fixedArea = (await page.getByTestId(FIXED_AREA_TEST_ID).boundingBox())!;
  const panel = (await page.getByRole("region", { name: "Conjunto de tarefas" }).boundingBox())!;
  const session = (await sessionCard(page, LAYOUT_SESSION_COUNT).boundingBox())!;
  expect(panel.y).toBeGreaterThanOrEqual(fixedArea.y + fixedArea.height);
  expect(panel.x + panel.width).toBeLessThanOrEqual(session.x);
  await expect(page.getByRole("button", { name: "Mover para…" })).toBeInViewport({ ratio: 1 });
  await expect(taskList(page).getByRole("listitem").last()).toBeInViewport();
}

test.describe("desktop 1280x720", () => {
  test.use({ viewport: DESKTOP });

  test("V-11a keeps the stage list, the phrase and Aprovar planejamento in the viewport with a short fixed area", async ({ page, seed, workSeed, signInAs }) => {
    await openWork(page, { seeds: { seed, workSeed, signInAs }, planning: "review", withTasks: false });
    await expect(stageTab(page, /^Planejamento/)).toHaveAttribute("aria-selected", "true");
    await expectPlanningBarInViewport(page, DESKTOP);
  });

  test("V-11c, CA-01 and CA-02 keeps the stage list, the bar and the tasks in the viewport at the last of 4 sessions of a 12-task plan", async ({ page, seed, workSeed, signInAs }, testInfo) => {
    await openWork(page, { seeds: { seed, workSeed, signInAs }, planning: "approved", withTasks: true });
    await stageTab(page, /^Tarefas/).click();
    await fillFourSessions(page);
    await page.screenshot({ path: testInfo.outputPath("tarefas-topo.png") });
    await sessionCard(page, LAYOUT_SESSION_COUNT).scrollIntoViewIfNeeded();
    await page.mouse.move(DESKTOP.width - 200, DESKTOP.height - 100);
    await page.mouse.wheel(0, DESKTOP.height * 4);
    await expect(sessionCard(page, 1)).not.toBeInViewport();
    await expectTasksBesideLastSession(page);
    await page.screenshot({ path: testInfo.outputPath("tarefas-fim.png") });
    await expect(page.getByRole("tablist", STAGE_LIST)).toBeInViewport();
    await expect(stageBar(page)).toBeInViewport();
    await expectFixedAreaFits(page, DESKTOP);
    await expectDialogOverFixedArea(page, DESKTOP);
  });
});

test.describe("mobile 390x844", () => {
  test.use({ viewport: MOBILE });

  test("V-11b keeps the same elements in the viewport, a short fixed area and no horizontal scroll", async ({ page, seed, workSeed, signInAs }) => {
    await openWork(page, { seeds: { seed, workSeed, signInAs }, planning: "review", withTasks: false });
    await expect(stageTab(page, /^Planejamento/)).toHaveAttribute("aria-selected", "true");
    await expectPlanningBarInViewport(page, MOBILE);
  });

  test("CA-14 moves the tasks by the menu, with no horizontal scroll", async ({ page, seed, workSeed, signInAs }, testInfo) => {
    await openWork(page, { seeds: { seed, workSeed, signInAs }, planning: "approved", withTasks: true });
    await stageTab(page, /^Tarefas/).click();
    await moveTasks(page, ["01", "02", "12"], /^Nova sessão$/);
    await markTask(page, "03");
    await page.screenshot({ path: testInfo.outputPath("tarefas-390.png") });
    await moveTasks(page, ["04"], /^Sessão 1/);
    await expect(sessionCard(page, 1).getByRole("listitem")).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);
    await page.screenshot({ path: testInfo.outputPath("tarefas-390-inteira.png"), fullPage: true });
  });
});

const FULL_FLOW_STAGES = [/^Planejamento/, /^Spec/, /^Tarefas/, /^Revisão/, /^QA/, /^Regressão/, /^Publicação/, /^Detalhes/];

function clippedTexts(tablist: Element) {
  return [...tablist.querySelectorAll("[role=tab] span:not([aria-hidden])")].filter((element) => element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).display !== "inline").map((element) => element.textContent);
}

test("CA-21 every stage of a full flow is written in full and the picked one comes into view", async ({ page, seed, workSeed, signInAs, db }, testInfo) => {
  test.slow();
  const operator = await seed.operator();
  const project = await seed.project({ label: "Etapas", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  commitBase(clone.path);
  const work = await workSeed.approvedWork(project, operator);
  const target = { taskId: work.taskId, projectId: project.id };
  await workSeed.specArtifact(target, { path: "docs/specs/envio/spec.md", content: "# Envio" });
  await workSeed.taskSet(target, LAYOUT_TASK_FILES);
  await seedAcceptedReviewCycle(db, target, operator);
  await seedApprovedRegression(db, { work: target, operator, folder: clone.path });
  await signInAs(page, operator);
  for (const { name, width, height } of ACCEPTANCE_SIZES) {
    await page.setViewportSize({ width, height });
    await page.goto(`/projects/${project.id}/work/${work.taskId}`);
    for (const stage of FULL_FLOW_STAGES) {
      await stageTab(page, stage).focus();
      await stageTab(page, stage).press("Enter");
      await expect(stageTab(page, stage)).toBeInViewport({ ratio: 1 });
    }
    expect(await page.getByRole("tablist", STAGE_LIST).evaluate(clippedTexts)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: testInfo.outputPath(`etapas-${name}.png`) });
  }
  await clone.cleanup();
});
