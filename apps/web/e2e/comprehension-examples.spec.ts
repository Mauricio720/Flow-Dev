import { expect, test } from "./fixtures";
import { EXAMPLES, examplePath, expectNoHorizontalScroll } from "./fixtures/comprehensionExamples";

const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 390, height: 844 }];
const WIDE_WIDTH = 1440;
const NARROW_WIDTH = 390;
const MIN_WIDE_EXPERIENCE_PX = 1100;
const SCHEMES = ["light", "dark"] as const;

test.beforeEach(async ({ page, seed, signInAs }) => {
  await signInAs(page, await seed.user());
});

for (const example of EXAMPLES) {
  test(`MC V-14a ${example.id} fits the three screen sizes`, async ({ page }) => {
    await page.goto(examplePath(example.id));
    const experience = page.getByRole("region", { name: "Experiência", exact: true });
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize(viewport);
      await expect(experience.getByRole("heading", { level: 3, name: example.lead })).toBeVisible();
      if (viewport.width === WIDE_WIDTH) expect((await experience.boundingBox())!.width).toBeGreaterThanOrEqual(MIN_WIDE_EXPERIENCE_PX);
      if (viewport.width === NARROW_WIDTH) await expect(experience.getByRole("button", { name: /^AGENTS\.md/ })).toHaveCount(0);
      if (viewport.width === NARROW_WIDTH && example.profile === "Instrução") await expect(experience.getByRole("listitem").filter({ hasText: "AGENTS.md → " }).first()).toBeVisible();
      await expectNoHorizontalScroll(page);
    }
  });

  test(`MC V-14b ${example.id} reads in the light and dark themes`, async ({ page }, testInfo) => {
    await page.goto(examplePath(example.id));
    const backgrounds = new Set<string>();
    for (const colorScheme of SCHEMES) {
      await page.emulateMedia({ colorScheme });
      await expect(page.getByRole("heading", { level: 1, name: `Exemplo de desenvolvimento: ${example.profile}` })).toBeVisible();
      await expect(page.getByRole("button", { name: `Evidências de ${example.lead}` })).toBeVisible();
      await expect(page.getByRole("heading", { level: 3, name: example.lead })).toBeVisible();
      backgrounds.add(await page.evaluate(() => getComputedStyle(document.body).backgroundColor));
      await page.screenshot({ path: testInfo.outputPath(`${example.id}-${colorScheme}.png`), fullPage: true });
    }
    expect(backgrounds.size).toBe(SCHEMES.length);
  });
}
