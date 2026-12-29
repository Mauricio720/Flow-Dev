import { expect, type Page } from "@playwright/test";

export const planRegion = (page: Page) => page.getByRole("region", { name: "Plano de execução" });
export const sessionCard = (page: Page, position: number) => planRegion(page).getByRole("listitem", { name: `Sessão ${position}`, exact: true });
export const taskList = (page: Page) => page.getByRole("list", { name: "Tarefas", exact: true });
export const taskItem = (page: Page, number: string) => taskList(page).getByRole("listitem").filter({ hasText: `Tarefa ${number}` });
export const markTask = (page: Page, number: string) => taskItem(page, number).getByRole("checkbox").check();

export async function moveTasks(page: Page, numbers: string[], destination: RegExp) {
  for (const number of numbers) await markTask(page, number);
  await page.getByRole("button", { name: "Mover para…" }).click();
  await page.getByRole("menuitem", { name: destination }).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

export const pageScroll = (page: Page) => page.getByRole("main").evaluate((element) => element.scrollTop);
