import { expect, type Locator, type Page } from "@playwright/test";

const STAGE_BAR = { name: "Estado e ações da etapa" };
const STAGE_LIST = { name: "Etapas do trabalho" };

export function stageTab(page: Page, name: RegExp): Locator {
  return page.getByRole("tablist", STAGE_LIST).getByRole("tab", { name });
}

export function stageBar(page: Page): Locator {
  return page.getByRole("region", STAGE_BAR);
}

export async function expectStageBarInViewport(page: Page, headline: string | RegExp, action?: { name: string | RegExp }) {
  const bar = stageBar(page);
  await expect(bar.getByText(headline)).toBeInViewport();
  if (action) await expect(bar.getByRole("button", action)).toBeInViewport();
}
