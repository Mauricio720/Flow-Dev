import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { startComprehensionWorker } from "./fixtures/comprehensionWorker";
import { e2eConfigured } from "./fixtures/environment";
import { createGitRepository } from "./fixtures/gitRepository";
import { seedVerifiedClone } from "./fixtures/qaCycleSeed";
import { ILLUSTRATION_ALT, PENDING_RULE, SKILL_PATH, SKILL_TEXT, skillHumanScenario } from "./fixtures/skillHumanScripts";

const GENERATION_TIMEOUT_MS = 15_000;
const STAGE_TEXTS = ["Lendo a fonte", "Montando a explicação"];
const WIDE_VIEWPORT = { width: 1440, height: 900 };
const MAX_SIDE_SPACE_PX = 50;
let stopWorker: (() => Promise<void>) | undefined;

test.beforeAll(async ({}, testInfo) => {
  if (e2eConfigured) stopWorker = await startComprehensionWorker(String(testInfo.project.use.baseURL), skillHumanScenario());
});

test.afterAll(async () => stopWorker?.());

async function configuredClone(remoteSlug: string) {
  const repository = await createGitRepository(remoteSlug);
  await mkdir(dirname(join(repository.path, SKILL_PATH)), { recursive: true });
  await writeFile(join(repository.path, SKILL_PATH), SKILL_TEXT);
  return repository;
}

async function followStages(page: Page) {
  for (const stage of STAGE_TEXTS) await expect(page.getByText(stage)).toBeVisible({ timeout: GENERATION_TIMEOUT_MS });
}

async function exploreExperience(page: Page) {
  await expect(page.getByRole("button", { name: /^Concluir.*Resultado/ })).toBeVisible();
  await page.getByRole("radio", { name: "Há tasks pendentes" }).check();
  await expect(page.getByRole("button", { name: /^Interromper.*Resultado/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Concluir.*Resultado/ })).toHaveCount(0);
  const consequence = page.getByRole("region", { name: "Consequência" });
  await expect(consequence).toContainText("A revisão é interrompida");
  await consequence.getByRole("button", { name: "Evidências de A revisão é interrompida" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ver na fonte" }).click();
  await expect(page.getByRole("dialog").locator("mark")).toHaveText(PENDING_RULE);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

async function expectUsesScreenWidth(page: Page) {
  const main = (await page.getByRole("main").boundingBox())!;
  const experience = (await page.getByRole("region", { name: "Experiência", exact: true }).boundingBox())!;
  expect(experience.x - main.x).toBeLessThanOrEqual(MAX_SIDE_SPACE_PX);
  expect(main.x + main.width - (experience.x + experience.width)).toBeLessThanOrEqual(MAX_SIDE_SPACE_PX);
}

test("MC V-13a a member follows the two stages of a skill, explores it, checks the source and sees the illustration", async ({ page, seed, db, signInAs }) => {
  const member = await seed.user();
  const project = await seed.project({ assignedTo: [member] });
  const clone = await configuredClone(project.repository);
  try {
    await seedVerifiedClone(db, { project, operator: member, path: clone.path });
    await signInAs(page, member);
    await page.setViewportSize(WIDE_VIEWPORT);
    await page.goto(`/projects/${project.id}/work`);
    await page.getByRole("navigation", { name: "Menus do projeto" }).getByRole("link", { name: "Skill Human" }).click();
    await page.getByRole("link", { name: "revisar", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: "revisar" })).toBeVisible();
    const itemUrl = page.url();
    await page.getByRole("button", { name: "Gerar", exact: true }).click();
    await followStages(page);
    await expect(page.getByRole("region", { name: "Experiência", exact: true })).toBeVisible({ timeout: GENERATION_TIMEOUT_MS });
    await expectUsesScreenWidth(page);
    await exploreExperience(page);
    await expect(page.getByRole("img", { name: ILLUSTRATION_ALT })).toBeVisible({ timeout: GENERATION_TIMEOUT_MS });
    await expect(page.getByText("Ilustração gerada por IA. Não é fonte.")).toBeVisible();
    expect(page.url()).toBe(itemUrl);
  } finally {
    await clone.cleanup();
  }
});
