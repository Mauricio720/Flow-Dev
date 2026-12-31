import type { Page } from "@playwright/test";

export const MAP_VIEWPORT = { width: 1440, height: 900 };

export function figure(page: Page, name: string) {
  return page.getByRole("group", { name, exact: true });
}

export async function openChat(page: Page) {
  await page.getByRole("button", { name: "Abrir chat" }).click();
}

export function breadcrumbLinks(page: Page) {
  return page.getByRole("navigation", { name: "Nível do mapa" }).getByRole("link");
}
