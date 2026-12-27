import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";
import { fiveHourWindow, seedAccountLimits, seedDefaultClaudeLimits, weekWindow } from "./fixtures/usageLimitsSeed";

const AI_ACCOUNTS_PATH = "/settings/ai-accounts";
const DEFAULT_WEEK_PERCENT = 40;

function defaultLoginCard(page: Page) {
  return page.getByRole("region", { name: "Login padrão desta máquina" });
}

const CLAUDE_LOGIN_COMMAND = /^CLAUDE_CONFIG_DIR='\/.+\/flow-dev\/agent-accounts\/[0-9a-f-]{36}' claude auth login$/;

test("V-12a a person registers, verifies and removes an AI account from the shell header", async ({ page, seed, signInAs }) => {
  const person = await seed.user();
  const project = await seed.project({ label: "Contas", assignedTo: [person] });
  await signInAs(page, person);
  await page.goto(`/projects/${project.id}`);
  await page.getByRole("link", { name: "Contas de IA", exact: true }).click();
  await expect(page).toHaveURL(/\/settings\/ai-accounts$/);
  const form = page.getByRole("form", { name: "Cadastrar conta" });
  await form.getByLabel("Provedor").selectOption({ label: "Claude Code" });
  await form.getByLabel("Nome da conta").fill("Pessoal");
  await form.getByRole("button", { name: "Cadastrar conta" }).click();
  const row = page.getByRole("listitem", { name: "Pessoal" });
  await expect(row.getByText("Aguardando login")).toBeVisible();
  await expect(row.getByText(CLAUDE_LOGIN_COMMAND)).toBeVisible();
  await row.getByRole("button", { name: "Verificar login" }).click();
  await expect(row.getByText("Logada")).toBeVisible();
  await row.getByRole("button", { name: "Remover", exact: true }).click();
  await row.getByRole("button", { name: "Remover conta" }).click();
  await expect(page.getByRole("listitem", { name: "Pessoal" })).toHaveCount(0);
  await expect(page.getByText("Nenhuma conta cadastrada ainda.", { exact: false })).toBeVisible();
});

test("V-13a V-13b the owner sees the limits of an account and of the default login", async ({ page, seed, db, signInAs }) => {
  const ana = await seed.user();
  const personal = await seed.agentAccount(ana, { provider: "claude", label: "Pessoal" });
  await seedAccountLimits(db, personal.id, [fiveHourWindow(14), weekWindow(18)]);
  await seedDefaultClaudeLimits(db, [weekWindow(DEFAULT_WEEK_PERCENT)]);
  await signInAs(page, ana);
  await page.goto(AI_ACCOUNTS_PATH);
  const row = page.getByRole("listitem", { name: "Pessoal" });
  await expect(row.getByRole("listitem", { name: /^Janela de 5 h, 14% usado/ })).toBeVisible();
  await expect(row.getByRole("listitem", { name: /^Semana, 18% usado/ })).toBeVisible();
  await expect(row.getByText(/^Lido às \d{2}:\d{2}$/)).toBeVisible();
  await expect(defaultLoginCard(page).getByRole("listitem", { name: /^Semana, 40% usado/ })).toBeVisible();
});

test("V-13c another person sees the default login and none of someone else's accounts", async ({ page, seed, db, signInAs }) => {
  const ana = await seed.user();
  const bruno = await seed.user();
  const personal = await seed.agentAccount(ana, { provider: "claude", label: "Pessoal" });
  await seedAccountLimits(db, personal.id, [fiveHourWindow(14), weekWindow(18)]);
  await seedDefaultClaudeLimits(db, [weekWindow(DEFAULT_WEEK_PERCENT)]);
  await signInAs(page, bruno);
  await page.goto(AI_ACCOUNTS_PATH);
  await expect(defaultLoginCard(page).getByRole("listitem", { name: /^Semana, 40% usado/ })).toBeVisible();
  await expect(page.getByRole("listitem", { name: "Pessoal" })).toHaveCount(0);
  await expect(page.getByRole("listitem", { name: /^(Janela de 5 h, 14%|Semana, 18%)/ })).toHaveCount(0);
});
