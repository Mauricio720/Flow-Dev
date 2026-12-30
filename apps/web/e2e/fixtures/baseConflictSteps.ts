import type { Page } from "@playwright/test";
import type { Sql } from "postgres";
import { expect } from "./index";
import { CONFLICT_FILE, FIRST_RESOLUTION, RESOLVE_MESSAGE, regressionDoneText } from "./baseConflictScripts";
import { stageBar, stageTab } from "./stageBar";

const WITHIN_THIRTY_SECONDS = { timeout: 30_000 };
const ONE_SECOND = { timeout: 1_000 };
const PUBLISH_BUTTON = { name: "Publicar", exact: true };
const START_BUTTON = { name: "Iniciar", exact: true };
const RERUN_BUTTON = { name: "Rodar de novo", exact: true };
const BACK_BUTTON = { name: "Voltar ao trabalho" };

export async function startRegressionAndAllowResolution(page: Page) {
  await stageTab(page, /^Regressão/).click();
  await stageBar(page).getByRole("button", START_BUTTON).click();
  await page.getByRole("dialog", { name: "Iniciar a Regressão" }).getByRole("button", START_BUTTON).click();
  await expect(stageBar(page).getByText("Resolvendo conflitos com a base")).toBeVisible(WITHIN_THIRTY_SECONDS);
  await stageBar(page).getByRole("button", { name: /^Abrir sessão/ }).click();
  const terminal = page.getByRole("dialog", { name: "Terminal" });
  await terminal.getByRole("textbox", { name: "Mensagem para o Claude" }).fill(RESOLVE_MESSAGE);
  await page.keyboard.press("Control+Enter");
  await expect(terminal.getByText(regressionDoneText(FIRST_RESOLUTION.run))).toBeVisible(WITHIN_THIRTY_SECONDS);
  await terminal.getByRole("button", BACK_BUTTON).click();
}

async function pendingWork(db: Sql, taskId: string) {
  const [row] = await db<{ pending: number }[]>`select ((select count(*) from task_terminal_sessions where task_id = ${taskId} and status <> 'ended') + (select count(*) from task_review_cycles where task_id = ${taskId} and kind = 'regression' and state <> 'approved'))::int as pending`;
  return row!.pending;
}

export async function reloadAfterSessionsEnd(page: Page, db: Sql, taskId: string) {
  await expect.poll(() => pendingWork(db, taskId), WITHIN_THIRTY_SECONDS).toBe(0);
  await page.reload();
}

async function retryOnStageWhileSessionsCloseIt(page: Page, stage: RegExp, check: () => Promise<void>) {
  await expect(async () => {
    await stageTab(page, stage).click(ONE_SECOND);
    await check();
  }).toPass(WITHIN_THIRTY_SECONDS);
}

export async function expectResolvedRound(page: Page, base: string, reason: string) {
  const integration = page.getByRole("list", { name: "Rodadas" }).getByRole("group", { name: "Integração da base" });
  const file = integration.getByText(CONFLICT_FILE, { exact: true });
  await retryOnStageWhileSessionsCloseIt(page, /^Regressão/, async () => {
    await expect(stageBar(page).getByText("Aprovada", { exact: true })).toBeVisible(ONE_SECOND);
    await expect(integration.getByText(`Base ${base} integrada com conflitos resolvidos`)).toBeVisible(ONE_SECOND);
    if (!await file.isVisible()) await integration.getByText("1 arquivo em conflito").click(ONE_SECOND);
    await expect(file).toBeVisible(ONE_SECOND);
    await expect(integration.getByText(`Combinou os dois: ${reason}`)).toBeVisible(ONE_SECOND);
  });
}

export async function publish(page: Page) {
  await retryOnStageWhileSessionsCloseIt(page, /^Publicação/, () => expect(stageBar(page).getByRole("button", PUBLISH_BUTTON)).toBeEnabled(ONE_SECOND));
  await stageBar(page).getByRole("button", PUBLISH_BUTTON).click();
  await page.getByRole("dialog", PUBLISH_BUTTON).getByRole("button", PUBLISH_BUTTON).click();
}

export async function expectRefusedPublication(page: Page, base: string) {
  const dialog = page.getByRole("dialog", PUBLISH_BUTTON);
  await expect(dialog.getByText(CONFLICT_FILE)).toBeVisible(WITHIN_THIRTY_SECONDS);
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("heading", { name: `A base ${base} conflita com o trabalho` })).toBeVisible();
  await expect(page.getByText(CONFLICT_FILE, { exact: true })).toBeVisible();
  await expect(page.getByText("Nada foi publicado.")).toBeVisible();
}

export async function rerunRegression(page: Page) {
  await page.getByRole("button", { name: "Rodar a Regressão de novo" }).click();
  await page.getByRole("dialog", RERUN_BUTTON).getByRole("button", RERUN_BUTTON).click();
  await expect(page.getByRole("dialog", RERUN_BUTTON)).toHaveCount(0);
  await page.addLocatorHandler(page.getByRole("dialog", { name: "Terminal" }), (terminal) => terminal.getByRole("button", BACK_BUTTON).click());
  await stageTab(page, /^Regressão/).click();
}
