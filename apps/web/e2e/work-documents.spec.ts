import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { stageTab } from "./fixtures/stageBar";
import { linkClone, startSession } from "./fixtures/conversationSteps";
import { DIRECT_REVIEW_CRITERION, DIRECT_REVIEW_ROUTE_SCRIPT } from "./fixtures/directExecutionReviewScripts";
import { expectEvidenceInDocument, expectNoSideScroll, expectReadsInSteps, experience, mode, step, widthOf } from "./fixtures/documentReadingChecks";
import { createGitRepository } from "./fixtures/gitRepository";
import { markTask, pageScroll, taskItem } from "./fixtures/planSteps";
import { writeSessionScript } from "./fixtures/sessionScript";
import { LAYOUT_TASK_FILES } from "./fixtures/stageLayoutSeed";
import { DOCUMENT_LIMIT, DOCUMENT_PATH, DOCUMENT_TEXT } from "./fixtures/workDocumentScripts";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const MIN_STAGE_WIDTH_PX = 1_100;
const GENERATION_TIMEOUT_MS = 20_000;
const GENERATE_BUTTONS = /^(Gerar|Gerar de novo|Gerar outra|Atualizar|Cancelar)$/;

async function openSpec(page: Page, path: string) {
  await page.goto(path);
  await stageTab(page, /^Spec/).click();
}

async function expectGeneratesAlone(page: Page) {
  await expect(mode(page, "Texto")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("article").getByText(DOCUMENT_LIMIT)).toBeVisible();
  await expect(page.getByText("A experiência ficou pronta.")).toBeVisible({ timeout: GENERATION_TIMEOUT_MS });
  await expect(mode(page, "Texto")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: GENERATE_BUTTONS })).toHaveCount(0);
}

test("CA-02, CA-03, CA-04, CA-06 and CA-17 a spec gets its experience alone, opens at the goal, reads in steps, shows the evidence and goes back to the text", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Documentos", assignedTo: [operator] });
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.specArtifact({ taskId: work.taskId, projectId: project.id }, { path: DOCUMENT_PATH, content: DOCUMENT_TEXT });
  const path = `/projects/${project.id}/work/${work.taskId}`;
  await signInAs(page, operator);
  await page.setViewportSize(DESKTOP);
  await openSpec(page, path);
  await expectGeneratesAlone(page);
  await openSpec(page, path);
  await expect(experience(page)).toBeVisible();
  expect(await widthOf(page)).toBeGreaterThanOrEqual(MIN_STAGE_WIDTH_PX);
  await expectReadsInSteps(page);
  await expectEvidenceInDocument(page);
  await mode(page, "Texto").click();
  await expect(page.getByRole("article").getByText(DOCUMENT_LIMIT)).toBeVisible();
  expect(await widthOf(page)).toBeGreaterThanOrEqual(MIN_STAGE_WIDTH_PX);
  await page.setViewportSize(MOBILE);
  await mode(page, "Experiência").click();
  await expect(page.getByText("Etapa 4 de 6")).toBeVisible();
  await expectNoSideScroll(page);
  await step(page, "1. Objetivo").click();
  await expect(page.getByText("Etapa 1 de 6")).toBeVisible();
  await expectNoSideScroll(page);
});

test("CA-19 and CA-20 the acceptance criteria get their experience alone and open in it, at the goal, among the session documents", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Critérios", assignedTo: [operator] });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.specArtifact({ taskId: work.taskId, projectId: project.id }, { path: "docs/notas.md", content: "# Notas\n" });
  await writeSessionScript(clone.path, DIRECT_REVIEW_ROUTE_SCRIPT, "route");
  await page.setViewportSize(DESKTOP);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await startSession(page, { projectId: project.id, taskId: work.taskId }, "Proposta de critérios.");
  const documents = page.getByRole("list", { name: "Documentos do trabalho" });
  await expect(async () => {
    await documents.getByRole("button", { name: "notas.md" }).click();
    await documents.getByRole("button", { name: "Critérios de aceite" }).click();
    await expect(mode(page, "Experiência")).toHaveAttribute("aria-selected", "true", { timeout: 1_000 });
  }).toPass({ timeout: GENERATION_TIMEOUT_MS });
  await expect(page.getByText("Etapa 1 de 5")).toBeVisible({ timeout: GENERATION_TIMEOUT_MS });
  await expect(experience(page).getByRole("region", { name: "Objetivo" }).getByText(DIRECT_REVIEW_CRITERION)).toBeVisible();
  await expect(page.getByRole("button", { name: "Aprovar critérios" })).toBeEnabled();
  await clone.cleanup();
});

test("CA-09 a task opens over the stage and closes with Escape, back where the operator was", async ({ page, seed, workSeed, signInAs }, testInfo) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Painel", assignedTo: [operator] });
  const work = await workSeed.approvedWork(project, operator);
  await workSeed.taskSet({ taskId: work.taskId, projectId: project.id }, LAYOUT_TASK_FILES);
  await signInAs(page, operator);
  await page.setViewportSize(DESKTOP);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await stageTab(page, /^Tarefas/).click();
  await markTask(page, "02");
  const row = taskItem(page, "09").getByRole("button");
  await row.scrollIntoViewIfNeeded();
  const scrolled = await pageScroll(page);
  await row.click();
  const dialog = page.getByRole("dialog", { name: /^09 — / });
  await expect(dialog.getByRole("article")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("documento.png") });
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(row).toBeFocused();
  await expect(taskItem(page, "02").getByRole("checkbox")).toBeChecked();
  expect(await pageScroll(page)).toBe(scrolled);
});
