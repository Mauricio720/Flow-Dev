import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { openProjectMenu, projectMenu, projectMenuButton } from "./fixtures/projectMenu";

const SIZES = [{ width: 390, height: 844 }, { width: 1024, height: 768 }, { width: 1440, height: 900 }];

async function expectFullWidth(page: Page, width: number) {
  for (const area of [page.locator("header"), page.locator("main")]) expect(await area.boundingBox()).toMatchObject({ x: 0, width });
}

for (const { width, height } of SIZES) {
  test(`CA-01 CA-02 CA-03 CA-05 the project menu opens over the full width content at ${width} px`, async ({ page, seed, signInAs }) => {
    const member = await seed.user();
    const project = await seed.project({ assignedTo: [member] });
    await page.setViewportSize({ width, height });
    await signInAs(page, member);
    await page.goto(`/projects/${project.id}`);
    await expect(projectMenuButton(page)).toBeInViewport({ ratio: 1 });
    await expect(projectMenu(page)).toHaveCount(0);
    await expectFullWidth(page, width);
    const menu = await openProjectMenu(page);
    await expect(menu.getByRole("group", { name: "Projeto ativo" })).toContainText(project.name);
    await expect.poll(async () => (await menu.boundingBox())?.x).toBe(0);
    await expectFullWidth(page, width);
    await menu.getByRole("link", { name: "Trabalho atribuído" }).click();
    await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/work$`));
    await expect(page.getByRole("heading", { name: "Trabalho atribuído" })).toBeVisible();
    await expect(projectMenu(page)).toHaveCount(0);
  });
}
