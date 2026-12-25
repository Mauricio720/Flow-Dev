import type { Locator, Page } from "@playwright/test";
import { expect } from ".";

export const EXAMPLES = [
  { id: "instruction-root-agents", profile: "Instrução", lead: "Mapa dos escopos" },
  { id: "rule-code-standards", profile: "Rule", lead: "Comentário que repete o código" },
  { id: "spec-session-task-selection", profile: "Spec", lead: "Da escolha ao salvamento, na aba \"Tarefas\"" },
  { id: "review-work-machines", profile: "Revisão", lead: "REPROVADO: 0 bloqueantes, 1 importante, 3 menores" },
];

const MAX_TAB_STEPS = 200;

export const examplePath = (id: string) => `/dev/comprehension/${id}`;

export async function expectNoHorizontalScroll(page: Page) {
  await page.evaluate(() => document.querySelectorAll("details").forEach((item) => { item.open = true; }));
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

export async function tabTo(page: Page, target: Locator) {
  for (let step = 0; step < MAX_TAB_STEPS; step += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error("The keyboard did not reach the element.");
}

export async function expectVisibleFocus(target: Locator) {
  await expect(target).toBeFocused();
  expect(await target.evaluate((element) => element.matches(":focus-visible") && getComputedStyle(element).outlineStyle !== "none")).toBe(true);
}
