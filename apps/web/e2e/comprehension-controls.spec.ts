import { expect, test } from "./fixtures";
import { examplePath, expectVisibleFocus, tabTo } from "./fixtures/comprehensionExamples";

const MAX_TRANSITION_SECONDS = 0.2;

test.beforeEach(async ({ page, seed, signInAs }) => {
  await signInAs(page, await seed.user());
});

test("MC V-14c the instruction example works with the keyboard alone", async ({ page }) => {
  await page.goto(examplePath("instruction-root-agents"));
  const first = page.getByRole("radio", { name: "apps/web" });
  await tabTo(page, first);
  await expectVisibleFocus(first);
  await page.keyboard.press("ArrowDown");
  await expectVisibleFocus(page.getByRole("radio", { name: "packages/api" }));
  await expect(page.getByRole("region", { name: "Consequência" })).toContainText("Instruções da raiz em packages/api");
  await page.getByRole("heading", { level: 1 }).click();
  const node = page.getByRole("button", { name: /^AGENTS\.md( ✓ Resultado)?$/ });
  await tabTo(page, node);
  await expectVisibleFocus(node);
  await page.keyboard.press("Enter");
  await expect(node).toHaveAttribute("aria-pressed", "true");
  const evidence = page.getByRole("button", { name: "Evidências de AGENTS.md", exact: true });
  await tabTo(page, evidence);
  await expectVisibleFocus(evidence);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectVisibleFocus(evidence);
  const detail = page.locator("summary").filter({ hasText: "Regras gerais e de testes" });
  await tabTo(page, detail);
  await expectVisibleFocus(detail);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("group").filter({ has: detail }).getByRole("table")).toBeVisible();
});

test("MC V-14d the review example filters by severity and compares expected with observed", async ({ page }) => {
  await page.goto(examplePath("review-work-machines"));
  const cases = page.getByRole("article", { name: "REPROVADO: 0 bloqueantes, 1 importante, 3 menores" });
  await cases.getByLabel("Severidade").selectOption("Menor");
  await expect(cases).toContainText("3 de 4 casos");
  await cases.getByRole("button", { name: /M-1 · Menor/ }).click();
  await expect(cases.getByRole("definition").filter({ hasText: "canEdit: false" })).toBeVisible();
  await expect(cases.getByRole("definition").filter({ hasText: "accountFailoverService.ts:56" })).toBeVisible();
});

test("MC V-14d the QA example tells passed, failed, not run and not informed apart", async ({ page }) => {
  await page.goto(examplePath("qa-execution-review"));
  const cases = page.getByRole("article", { name: "Resultado por cenário" });
  for (const [situation, count] of [["passou", "15 de 19 casos"], ["não executado", "1 de 19 casos"], ["falhou", "3 de 19 casos"]] as const) {
    await cases.getByLabel("Situação").selectOption({ label: situation });
    await expect(cases).toContainText(count);
  }
  await cases.getByRole("button", { name: /EXEC-execution-ended-mid-review/ }).click();
  await expect(cases.getByRole("term").filter({ hasText: "Esperado" }).locator("+ dd")).toHaveText("não informado");
});

test("MC V-14e selecting a node has no transition under reduced motion", async ({ page }) => {
  await page.goto(examplePath("instruction-root-agents"));
  const node = page.getByRole("button", { name: /^AGENTS\.md( ✓ Resultado)?$/ });
  const transition = () => node.evaluate((element) => ({ property: getComputedStyle(element).transitionProperty, seconds: Math.max(...getComputedStyle(element).transitionDuration.split(",").map(parseFloat)) }));
  await node.click();
  expect((await transition()).property).not.toBe("none");
  expect((await transition()).seconds).toBeLessThanOrEqual(MAX_TRANSITION_SECONDS);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: /^apps\/web\/AGENTS\.md/ }).click();
  expect((await transition()).property).toBe("none");
});
