import type { Locator, Page } from "@playwright/test";
import type { Sql } from "postgres";
import { expect, test } from "./fixtures";
import { BLOCKING_BUG_TITLE, BUG_CAPTURE_ALT, FRICTION_BUG_TITLE, OPERATOR_TEXT, OVERVIEW_TEXT, REPORT_CAPTURE_ALT, REPORT_ONE_PATH } from "./fixtures/qaBugsDocuments";
import { CAPTURE_SIZE, seedQaBugsCycle } from "./fixtures/qaBugsSeed";
import { seedReviewedWork } from "./fixtures/qaCycleSeed";
import type { ProjectSeed, SeededUser } from "./fixtures/seed";
import { stageTab } from "./fixtures/stageBar";
import type { WorkSeed } from "./fixtures/workSeed";

const AUTHORIZED_IMAGE_ROUTE = /\/api\/qa-images\/[0-9a-f-]{36}$/;

type OpenInput = { page: Page; seed: ProjectSeed; workSeed: WorkSeed; db: Sql; signInAs: (page: Page, user: SeededUser) => Promise<void> };

async function openSeededQa({ page, seed, workSeed, db, signInAs }: OpenInput) {
  const operator = await seed.operator();
  const project = await seed.project({ label: "QA bugs", assignedTo: [operator] });
  const work = await seedReviewedWork({ workSeed, db, project, operator });
  await seedQaBugsCycle(db, { taskId: work.taskId, projectId: project.id }, operator);
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^QA/).click();
}

async function openBugs(page: Page) {
  await page.getByRole("tab", { name: "Bugs", exact: true }).click();
  return page.getByRole("list", { name: "Bugs" }).getByRole("group");
}

const naturalWidth = (image: Locator) => image.evaluate((element: HTMLImageElement) => (element.complete ? element.naturalWidth : 0));

test("V-13a the rejected round shows its verdict, bug counts and summary with the full report collapsed", async ({ page, seed, workSeed, signInAs, db }) => {
  await openSeededQa({ page, seed, workSeed, db, signInAs });
  await page.getByRole("list", { name: "Rodadas" }).getByRole("button", { name: /^Rodada 1/ }).click();
  const report = page.getByRole("article", { name: "Relatório" });
  await expect(report.getByRole("heading", { name: "Reprovada", exact: true })).toBeVisible();
  await expect(report.getByText("2 bugs nesta rodada · 2 abertos")).toBeVisible();
  await expect(report.getByText("Impede concluir 1 · Atrito 1")).toBeVisible();
  await expect(report.getByRole("region", { name: "Resumo", exact: true })).toContainText(OVERVIEW_TEXT);
  await expect(report.getByRole("region", { name: "O que depende de você" })).toContainText(OPERATOR_TEXT);
  const capture = report.getByRole("img", { name: REPORT_CAPTURE_ALT });
  await expect(capture).toBeHidden();
  await report.getByText("Ver relatório completo").click();
  await expect(report.getByText(REPORT_ONE_PATH, { exact: true })).toBeVisible();
  await capture.scrollIntoViewIfNeeded();
  await expect.poll(() => naturalWidth(capture)).toBe(CAPTURE_SIZE.width);
});

test("V-13b the Bugs sub-tab lists each bug once with its latest status and rounds", async ({ page, seed, workSeed, signInAs, db }) => {
  await openSeededQa({ page, seed, workSeed, db, signInAs });
  const cards = await openBugs(page);
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText(FRICTION_BUG_TITLE);
  await expect(cards.nth(0)).toContainText("Aberto");
  await expect(cards.nth(1)).toContainText(BLOCKING_BUG_TITLE);
  await expect(cards.nth(1)).toContainText("Verificado");
  await expect(cards.nth(1)).toContainText("Achado na rodada 1 · atualizado na rodada 2");
});

test("V-13c a bug card shows its capture through the authorized route and enlarges it in a dialog", async ({ page, seed, workSeed, signInAs, db }) => {
  await openSeededQa({ page, seed, workSeed, db, signInAs });
  const card = (await openBugs(page)).filter({ hasText: BLOCKING_BUG_TITLE });
  await card.getByText(BLOCKING_BUG_TITLE).click();
  const thumbnail = card.getByRole("button", { name: `Ampliar captura: ${BUG_CAPTURE_ALT}` });
  await thumbnail.scrollIntoViewIfNeeded();
  await expect(thumbnail.locator("img")).toHaveAttribute("src", AUTHORIZED_IMAGE_ROUTE);
  await expect.poll(() => naturalWidth(thumbnail.locator("img"))).toBe(CAPTURE_SIZE.width);
  await thumbnail.click();
  const dialog = page.getByRole("dialog", { name: BLOCKING_BUG_TITLE });
  const enlarged = dialog.getByRole("img", { name: BUG_CAPTURE_ALT });
  await expect.poll(() => naturalWidth(enlarged)).toBe(CAPTURE_SIZE.width);
  expect((await enlarged.boundingBox())?.width).toBe(CAPTURE_SIZE.width);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(thumbnail).toBeFocused();
});
