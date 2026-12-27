import type { Page } from "@playwright/test";
import type { Sql } from "postgres";
import { expect } from "./index";
import { CHECKS_QUESTION, VISIBILITY_QUESTION } from "./sessionScript";
import { fiveHourWindow, seedDefaultClaudeLimits, weekWindow } from "./usageLimitsSeed";

const START = { name: "Iniciar sessão" };
const WITHIN_TEN_SECONDS = { timeout: 10_000 };

export async function linkClone(page: Page, projectId: string, path: string) {
  await page.goto(`/projects/${projectId}/settings`);
  await page.getByLabel("Pasta do clone").fill(path);
  await page.getByRole("button", { name: "Salvar pasta" }).click();
  await expect(page.getByText(/^Verificada em /)).toBeVisible();
}

export async function startSession(page: Page, work: { projectId: string; taskId: string }, opening = "Vou começar pela análise.") {
  await page.goto(`/projects/${work.projectId}/work/${work.taskId}`);
  await page.getByRole("button", START).click();
  const dialog = page.getByRole("dialog", START);
  await dialog.getByRole("radio", { name: /Aceitar edições, perguntar comandos/ }).check();
  await dialog.getByRole("button", START).click();
  await expect(page.getByText(opening)).toBeVisible(WITHIN_TEN_SECONDS);
}

export async function answerQuestions(page: Page) {
  const visibility = page.getByRole("group", { name: VISIBILITY_QUESTION });
  await visibility.getByRole("radio", { name: /Só membros/ }).click();
  const checks = page.getByRole("group", { name: CHECKS_QUESTION });
  await checks.getByRole("checkbox", { name: /lint/ }).check();
  await checks.getByRole("checkbox", { name: /test/ }).check();
  await page.getByRole("button", { name: "Enviar respostas" }).click();
}

export const consumption = (page: Page) => page.getByRole("region", { name: "Consumo da sessão" });

export function seedSessionLimits(sql: Sql) {
  return seedDefaultClaudeLimits(sql, [fiveHourWindow(14), weekWindow(18)]);
}

export async function expectConsumptionInViewport(page: Page) {
  await expect(consumption(page).getByText(/^Tokens/)).toBeInViewport();
  await expect(consumption(page).getByRole("listitem", { name: /^Janela de 5 h, 14% usado/ })).toBeInViewport();
  await expect(consumption(page).getByRole("listitem", { name: /^Semana, 18% usado/ })).toBeInViewport();
}
