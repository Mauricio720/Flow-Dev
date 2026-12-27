import { expect, type Page } from "@playwright/test";
import { DOCUMENT_GOAL, DOCUMENT_LIMIT, RULES_SUMMARY } from "./workDocumentScripts";

export const mode = (page: Page, name: "Experiência" | "Texto") => page.getByRole("tablist", { name: "Forma de leitura" }).getByRole("tab", { name });
export const experience = (page: Page) => page.getByRole("region", { name: "Experiência", exact: true });
export const step = (page: Page, name: string) => page.getByRole("navigation", { name: "Etapas da leitura" }).getByRole("button", { name });
export const widthOf = async (page: Page) => (await page.getByRole("tabpanel", { name: /^(Experiência|Texto)$/ }).boundingBox())!.width;

export async function expectNoSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await page.getByRole("main").evaluate((main) => main.scrollWidth - main.clientWidth)).toBeLessThanOrEqual(0);
}

export async function expectReadsInSteps(page: Page) {
  await expect(page.getByText("Etapa 1 de 6")).toBeVisible();
  await expect(experience(page).getByRole("region", { name: "Objetivo" }).getByText(DOCUMENT_GOAL)).toBeVisible();
  await expect(experience(page).getByText("O documento não diz.")).toHaveCount(2);
  await page.getByRole("button", { name: "Próxima" }).click();
  await expect(page.getByText("O documento não compara hoje e depois.")).toBeVisible();
  await step(page, "4. Regras").click();
  await expect(page.getByRole("heading", { level: 2, name: "Regras" })).toBeFocused();
  await expect(page.getByText(RULES_SUMMARY)).toBeVisible();
}

export async function expectEvidenceInDocument(page: Page) {
  await page.getByText("Ver mais (1)").click();
  await experience(page).getByRole("radio", { name: "Há tasks pendentes" }).check();
  await page.getByRole("button", { name: "Evidências de A revisão é interrompida" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ver na fonte" }).click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(DOCUMENT_LIMIT);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}
