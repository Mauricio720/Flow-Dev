import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { stageTab } from "./fixtures/stageBar";
import { DOCUMENT_LIMIT, DOCUMENT_PATH, DOCUMENT_TEXT } from "./fixtures/workDocumentScripts";

const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const MIN_EXPERIENCE_WIDTH_PX = 1_100;
const TEXT_WIDTH_PX = 768;
const GENERATION_TIMEOUT_MS = 20_000;
const GENERATE_BUTTONS = /^(Gerar|Gerar de novo|Gerar outra|Atualizar|Cancelar)$/;

const mode = (page: Page, name: "Experiência" | "Texto") => page.getByRole("tablist", { name: "Forma de leitura" }).getByRole("tab", { name });
const experience = (page: Page) => page.getByRole("region", { name: "Experiência", exact: true });
const widthOf = async (page: Page) => (await page.getByRole("tabpanel", { name: /^(Experiência|Texto)$/ }).boundingBox())!.width;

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

async function expectEvidenceInDocument(page: Page) {
  await experience(page).getByRole("radio", { name: "Há tasks pendentes" }).check();
  await page.getByRole("button", { name: "Evidências de A revisão é interrompida" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ver na fonte" }).click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(DOCUMENT_LIMIT);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("CA-02, CA-07, CA-12 and CA-15 a spec gets its experience alone, opens in it, shows the evidence and goes back to the text", async ({ page, seed, workSeed, signInAs }) => {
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
  expect(await widthOf(page)).toBeGreaterThanOrEqual(MIN_EXPERIENCE_WIDTH_PX);
  await expectEvidenceInDocument(page);
  await mode(page, "Texto").click();
  await expect(page.getByRole("article").getByText(DOCUMENT_LIMIT)).toBeVisible();
  expect(await widthOf(page)).toBeLessThanOrEqual(TEXT_WIDTH_PX);
  await page.setViewportSize(MOBILE);
  await mode(page, "Experiência").click();
  await expect(experience(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);
  expect(await page.getByRole("main").evaluate((main) => main.scrollWidth - main.clientWidth)).toBeLessThanOrEqual(0);
});
