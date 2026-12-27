import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { Locator, Page, TestInfo } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { ACCEPTANCE_SIZES, COLOR_SCHEMES, expectNoHorizontalOverflow, expectWholePlaceholders, expectWholeText } from "./fixtures/layoutChecks";
import { seedVerifiedClone } from "./fixtures/qaCycleSeed";
import { SKILL_PATH, SKILL_TEXT } from "./fixtures/skillHumanScripts";
import { fiveHourWindow, seedAccountLimits, weekWindow } from "./fixtures/usageLimitsSeed";

const ATTENTION_PERCENT = 78;
const CRITICAL_PERCENT = 94;
const WORK_SCREEN = "trabalho";

type Screen = { name: string; path: string; action: (page: Page) => Locator };

function mainScreens(projectId: string, taskId: string): Screen[] {
  const project = `/projects/${projectId}`;
  return [
    { name: WORK_SCREEN, path: `${project}/work/${taskId}`, action: (page) => page.getByRole("button", { name: "Iniciar sessão" }) },
    { name: "trabalho-atribuido", path: `${project}/work`, action: (page) => page.getByRole("list", { name: "Trabalho em andamento" }).getByRole("link").first() },
    { name: "skill-human", path: `${project}/skill-human`, action: (page) => page.getByRole("link", { name: "revisar", exact: true }) },
    { name: "visao-geral", path: project, action: (page) => page.getByRole("link", { name: "Nova intenção" }) },
    { name: "criacao-de-issue", path: `${project}/issues`, action: (page) => page.getByRole("textbox", { name: "Mensagem para o Issue Author" }) },
    { name: "contas-de-ia", path: "/settings/ai-accounts", action: (page) => page.getByRole("listitem", { name: "Pessoal" }).getByRole("button", { name: "Verificar login" }) },
    { name: "catalogo", path: "/projects", action: (page) => page.getByRole("link", { name: "Criar projeto" }).first() },
  ];
}

function otherScreens(projectId: string): Omit<Screen, "action">[] {
  return [
    { name: "configuracoes", path: `/projects/${projectId}/settings` },
    { name: "criacao-de-projeto", path: "/projects/new" },
    { name: "notificacoes", path: "/settings/notifications" },
    { name: "acessos", path: "/admin/access" },
  ];
}

function squeezedCrumbs(trail: Element) {
  return [...trail.querySelectorAll("li:first-child, li[aria-current]")].filter((crumb) => crumb.scrollWidth > crumb.clientWidth + 1).map((crumb) => crumb.textContent);
}

async function expectReadableTrail(page: Page) {
  for (const trail of await page.getByRole("navigation", { name: "Trilha" }).all()) expect(await trail.evaluate(squeezedCrumbs)).toEqual([]);
}

async function expectWholeAccountNames(page: Page) {
  const names = page.getByRole("region", { name: "Limites das contas em uso" }).getByText(/· Login padrão desta máquina$/);
  await expect(names).toHaveCount(2);
  await expectWholeText(names);
}

async function checkSchemes(page: Page, name: string, testInfo: TestInfo) {
  await expectReadableTrail(page);
  await expectWholePlaceholders(page);
  for (const colorScheme of COLOR_SCHEMES) {
    await page.emulateMedia({ colorScheme });
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`${name}-${colorScheme}.png`), animations: "disabled" });
  }
}

for (const { name: size, width, height } of ACCEPTANCE_SIZES) {
  test(`CA-21 the main screens fit on ${size} with the main action visible in both themes`, async ({ page, seed, workSeed, signInAs, db }, testInfo) => {
    test.slow();
    const operator = await seed.operator({ admin: true });
    const project = await seed.project({ label: "Telas", assignedTo: [operator] });
    const account = await seed.agentAccount(operator, { provider: "claude", label: "Pessoal" });
    await seedAccountLimits(db, account.id, [fiveHourWindow(ATTENTION_PERCENT), weekWindow(CRITICAL_PERCENT)]);
    const clone = await createGitRepository(project.repository);
    await mkdir(dirname(join(clone.path, SKILL_PATH)), { recursive: true });
    await writeFile(join(clone.path, SKILL_PATH), SKILL_TEXT);
    await seedVerifiedClone(db, { project, operator, path: clone.path });
    const work = await workSeed.approvedWork(project, operator);
    await page.setViewportSize({ width, height });
    await signInAs(page, operator);
    for (const screen of mainScreens(project.id, work.taskId)) {
      await page.goto(screen.path);
      await expect(screen.action(page)).toBeInViewport({ ratio: 1 });
      if (screen.name === WORK_SCREEN) await expectWholeAccountNames(page);
      await checkSchemes(page, screen.name, testInfo);
    }
    await clone.cleanup();
  });

  test(`CA-22 the other screens have no horizontal scroll on ${size}`, async ({ page, seed, signInAs }, testInfo) => {
    test.slow();
    const admin = await seed.operator({ admin: true });
    const project = await seed.project({ label: "Telas", assignedTo: [admin] });
    await page.setViewportSize({ width, height });
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await checkSchemes(page, "login", testInfo);
    await signInAs(page, admin);
    for (const screen of otherScreens(project.id)) {
      await page.goto(screen.path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await checkSchemes(page, screen.name, testInfo);
    }
  });
}
