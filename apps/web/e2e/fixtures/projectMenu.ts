import { expect, type Page } from "@playwright/test";

const OPEN_ATTEMPT = { timeout: 1_000 };

export const projectMenu = (page: Page) => page.getByRole("dialog", { name: "Menu do projeto" });
export const projectMenuButton = (page: Page) => page.getByRole("button", { name: "Abrir menu do projeto" });

export async function openProjectMenu(page: Page) {
  const menu = projectMenu(page);
  // O clique se perde quando chega antes da hidratação da página.
  await expect(async () => {
    if (!(await menu.isVisible())) await projectMenuButton(page).click(OPEN_ATTEMPT);
    await expect(menu).toBeVisible(OPEN_ATTEMPT);
  }).toPass();
  return menu;
}

export async function closeProjectMenu(page: Page) {
  await page.keyboard.press("Escape");
  await expect(projectMenu(page)).toHaveCount(0);
}
