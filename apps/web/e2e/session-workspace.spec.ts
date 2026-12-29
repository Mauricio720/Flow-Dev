import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { linkClone, startSession } from "./fixtures/conversationSteps";
import { createGitRepository } from "./fixtures/gitRepository";
import { ACCEPTANCE_SIZES, COLOR_SCHEMES, expectNoHorizontalOverflow } from "./fixtures/layoutChecks";
import { LONG_CLOSING, LONG_CONVERSATION_SCRIPT, LONG_OPENING } from "./fixtures/longConversationScript";
import { CHECKS_QUESTION, VISIBILITY_QUESTION, writeSessionScript } from "./fixtures/sessionScript";
import { DOCUMENT_LIMIT, DOCUMENT_PATH, DOCUMENT_TEXT } from "./fixtures/workDocumentScripts";

const WIDE_FROM_PX = 1_024;
const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const GENERATION = { timeout: 25_000 };
const DOCUMENT_SHARE = { min: 0.55, max: 0.65 };
const SEND = { name: "Enviar respostas" };

const sessionView = (page: Page, name: RegExp) => page.getByRole("tablist", { name: "Partes da sessão" }).getByRole("tab", { name });
const documentText = (page: Page) => page.getByRole("article").getByText(DOCUMENT_LIMIT);

async function expectSideBySide(page: Page, width: number) {
  const pane = (await page.getByRole("tabpanel", { name: "Documento", exact: true }).boundingBox())!;
  expect(pane.width / width).toBeGreaterThan(DOCUMENT_SHARE.min);
  expect(pane.width / width).toBeLessThan(DOCUMENT_SHARE.max);
  await expect(page.getByRole("button", SEND)).toBeInViewport({ ratio: 1 });
}

async function openDocumentTab(page: Page) {
  await expect(page.getByRole("button", SEND)).toBeInViewport({ ratio: 1 });
  await sessionView(page, /^Documento/).click();
  await expect(sessionView(page, /^Conversa.*aguardando você/)).toBeVisible();
}

async function readExperience(page: Page, testInfo: TestInfo) {
  await expect(page.getByText("A experiência ficou pronta.")).toBeVisible(GENERATION);
  await page.getByRole("tab", { name: "Experiência", exact: true }).click();
  await expect(page.getByRole("region", { name: "Experiência", exact: true })).toBeVisible();
  for (const colorScheme of COLOR_SCHEMES) {
    await page.emulateMedia({ colorScheme });
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`sessao-${colorScheme}.png`), animations: "disabled" });
  }
}

async function answer(page: Page) {
  await page.getByRole("group", { name: VISIBILITY_QUESTION }).getByRole("radio", { name: /Só membros/ }).click();
  await expect(page.getByRole("button", SEND)).toBeInViewport({ ratio: 1 });
  await page.getByRole("group", { name: CHECKS_QUESTION }).getByRole("checkbox", { name: /lint/ }).check();
  await page.getByRole("button", SEND).click();
  await expect(page.getByText(LONG_CLOSING)).toBeInViewport(WITHIN_TEN_SECONDS);
}

for (const { name, width, height } of ACCEPTANCE_SIZES) {
  test(`CA-04 CA-05 CA-07 CA-08 CA-12 on ${name} the captured document shows up beside the open question and the answer goes through`, async ({ page, seed, workSeed, signInAs }, testInfo) => {
    test.slow();
    const operator = await seed.operator();
    const project = await seed.project({ label: "Painéis", assignedTo: [operator] });
    const clone = await createGitRepository(project.repository);
    const work = await workSeed.approvedWork(project, operator);
    await writeSessionScript(clone.path, LONG_CONVERSATION_SCRIPT);
    await page.setViewportSize({ width, height });
    await signInAs(page, operator);
    await linkClone(page, project.id, clone.path);
    await startSession(page, { projectId: project.id, taskId: work.taskId }, LONG_OPENING);
    await expect(page.getByRole("button", SEND)).toBeInViewport({ ratio: 1, ...WITHIN_TEN_SECONDS });
    await workSeed.specArtifact({ taskId: work.taskId, projectId: project.id }, { path: DOCUMENT_PATH, content: DOCUMENT_TEXT });
    await expect(page.getByRole("tabpanel", { name: "Documento", exact: true, includeHidden: true })).toBeAttached(WITHIN_TEN_SECONDS);
    const wide = width >= WIDE_FROM_PX;
    await page.screenshot({ path: testInfo.outputPath("pergunta.png") });
    if (wide) await expectSideBySide(page, width);
    else await openDocumentTab(page);
    await expect(page.getByRole("tab", { name: "Experiência", exact: true })).toHaveAttribute("aria-selected", "true", WITHIN_TEN_SECONDS);
    await page.getByRole("tab", { name: "Texto", exact: true }).click();
    await expect(documentText(page)).toBeVisible(WITHIN_TEN_SECONDS);
    await readExperience(page, testInfo);
    if (!wide) await sessionView(page, /^Conversa/).click();
    await answer(page);
    await expectNoHorizontalOverflow(page);
    await clone.cleanup();
  });
}
