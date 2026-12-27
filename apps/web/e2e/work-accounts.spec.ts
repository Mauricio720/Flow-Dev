import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { createGitRepository } from "./fixtures/gitRepository";
import { fiveHourWindow, seedAccountLimits, weekWindow } from "./fixtures/usageLimitsSeed";
import { WORKTREE_SCRIPT, WORKTREE_SESSION_TEXT, writeSessionScript } from "./fixtures/sessionScript";

const START = { name: "Iniciar sessão" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };
const CLAUDE_ACCOUNT = { name: "Conta do Claude Code" };
const STAGE_LIST = { name: "Etapas do trabalho" };
const DETAILS_TAB = { name: /^Detalhes/ };
const PLANNING_TAB = { name: /^Planejamento/ };

async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

test("V-12b the operator chooses the Trabalho account and the session opens and is listed in it", async ({ page, seed, workSeed, signInAs }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Contas", assignedTo: [operator] });
  await seed.agentAccount(operator, { provider: "claude", label: "Pessoal" });
  await seed.agentAccount(operator, { provider: "claude", label: "Trabalho" });
  const clone = await createGitRepository(project.repository);
  const work = await workSeed.approvedWork(project, operator);
  await writeSessionScript(clone.path, WORKTREE_SCRIPT);
  await signInAs(page, operator);
  await linkClone(page, project.id, clone.path);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await expect(page.getByRole("tablist", STAGE_LIST)).toBeInViewport();
  await page.getByRole("tab", DETAILS_TAB).click();
  const select = page.getByRole("combobox", CLAUDE_ACCOUNT);
  await select.selectOption({ label: "Trabalho · Logada" });
  await expect(select.locator("option:checked")).toHaveText("Trabalho · Logada");
  await select.focus();
  await page.keyboard.press("ArrowUp");
  await expect(select.locator("option:checked")).toHaveText("Pessoal · Logada");
  await select.selectOption({ label: "Trabalho · Logada" });
  await expect(select.locator("option:checked")).toHaveText("Trabalho · Logada");
  await page.getByRole("tab", PLANNING_TAB).click();
  await page.getByRole("button", START).click();
  const dialog = page.getByRole("dialog", START);
  await expect(dialog.getByText("Conta: Trabalho")).toBeVisible();
  await dialog.getByRole("button", START).click();
  await expect(page.getByText(WORKTREE_SESSION_TEXT)).toBeVisible(WITHIN_TEN_SECONDS);
  await expect(page.getByRole("dialog", { name: "Terminal" }).getByText("Conta: Trabalho")).toBeVisible();
  await clone.cleanup();
});

test("CA-01 CA-02 the operator sees the limits on every tab, opens them and reaches the account choice", async ({ page, seed, workSeed, signInAs, db }) => {
  const operator = await seed.operator();
  const project = await seed.project({ label: "Limites", assignedTo: [operator] });
  const account = await seed.agentAccount(operator, { provider: "claude", label: "Pessoal" });
  await seedAccountLimits(db, account.id, [fiveHourWindow(14), weekWindow(18)]);
  const work = await workSeed.approvedWork(project, operator);
  await signInAs(page, operator);
  await page.goto(`/projects/${project.id}/work/${work.taskId}`);
  await page.getByRole("tab", DETAILS_TAB).click();
  await page.getByRole("combobox", CLAUDE_ACCOUNT).selectOption({ label: "Pessoal · Logada" });
  const strip = page.getByRole("region", { name: "Limites das contas em uso" });
  await expect(strip.getByRole("group", { name: "Claude Code · Pessoal" })).toBeVisible();
  await expect(strip.getByRole("listitem", { name: /^Janela de 5 h, 14% usado/ })).toBeVisible();
  await expect(strip.getByRole("listitem", { name: /^Semana, 18% usado/ })).toBeVisible();
  await page.getByRole("tab", PLANNING_TAB).click();
  await expect(strip.getByRole("listitem", { name: /^Semana, 18% usado/ })).toBeInViewport();
  await strip.getByRole("button", { name: "Ver limites" }).press("Enter");
  await expect(strip.getByRole("listitem", { name: /^Janela de 5 h, 14% usado/ })).toBeVisible();
  await expect(strip.getByText(/^Lido /).first()).toBeVisible();
  await strip.getByRole("button", { name: "Trocar conta do Claude Code" }).click();
  await expect(page.getByRole("tab", DETAILS_TAB)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("combobox", CLAUDE_ACCOUNT)).toBeFocused();
});
