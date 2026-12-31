import type { Locator, Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { breadcrumbLinks, figure, MAP_VIEWPORT } from "./fixtures/mapPage";
import { SHOP_LAYOUT } from "./fixtures/mapSeed";

const MAX_TABS = 60;
const LARGE_STEP_PX = 20;
const STEPS_DOWN = 3;
const FIGURE_WIDTH = 240;
const FIGURE_HEIGHT = 128;
const LOJA = "Loja, Frontend, Planejado";
const BACKEND = "Backend, Backend, Planejado";
const PEDIDOS = "Pedidos, Backend, Planejado";

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let step = 0; step < MAX_TABS; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  await expect(target).toBeFocused();
}

async function moveLojaDown(page: Page) {
  await tabTo(page, figure(page, LOJA));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("complementary", { name: "Inspetor" }).getByRole("heading", { name: "Loja" })).toBeVisible();
  const saved = page.waitForResponse((response) => response.url().includes("applicationMap.movePositions") && response.ok());
  for (let step = 0; step < STEPS_DOWN; step += 1) await page.keyboard.press("Shift+ArrowDown");
  await saved;
  await page.keyboard.press("Escape");
}

async function expectMovedLoja(page: Page) {
  const loja = (await figure(page, LOJA).boundingBox())!;
  const backend = (await figure(page, BACKEND).boundingBox())!;
  expect((loja.x - backend.x) / loja.width).toBeCloseTo((SHOP_LAYOUT.loja.x - SHOP_LAYOUT.backend.x) / FIGURE_WIDTH, 1);
  expect((loja.y - backend.y) / loja.height).toBeCloseTo((STEPS_DOWN * LARGE_STEP_PX) / FIGURE_HEIGHT, 1);
}

test("MC V-14a the map is used with the keyboard only and keeps position and level after reloading", async ({ page, seed, mapSeed, signInAs }) => {
  const member = await seed.operator();
  const project = await seed.project({ assignedTo: [member] });
  const { backendId } = await mapSeed.shop(project.id);
  await signInAs(page, member);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/map`);
  await moveLojaDown(page);
  await tabTo(page, page.getByRole("button", { name: "Abrir Backend" }));
  await page.keyboard.press("Enter");
  await expect(figure(page, PEDIDOS)).toBeVisible();
  await page.reload();
  await expect(figure(page, PEDIDOS)).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/projects/${project.id}/map/${backendId}$`));
  await expect(breadcrumbLinks(page)).toHaveText(["System Design", "Backend"]);
  await tabTo(page, breadcrumbLinks(page).first());
  await page.keyboard.press("Enter");
  await expect(figure(page, BACKEND)).toBeVisible();
  await expectMovedLoja(page);
});

test("MC V-14b another member of the project opens the level address and sees the same path", async ({ page, seed, mapSeed, signInAs }) => {
  const author = await seed.operator();
  const other = await seed.operator();
  const project = await seed.project({ assignedTo: [author, other] });
  const { backendId } = await mapSeed.shop(project.id);
  await signInAs(page, other);
  await page.setViewportSize(MAP_VIEWPORT);
  await page.goto(`/projects/${project.id}/map/${backendId}`);
  await expect(breadcrumbLinks(page)).toHaveText(["System Design", "Backend"]);
  await expect(figure(page, PEDIDOS)).toBeVisible();
});
