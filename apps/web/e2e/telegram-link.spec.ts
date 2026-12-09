import { expect, test } from "./fixtures";
import { sendStartToBot } from "./fixtures/fakeTelegram";

const WITHIN_TWENTY_SECONDS = { timeout: 20_000 };
const BOT_LINK = /^https:\/\/t\.me\/flow_dev_e2e_bot\?start=/;

test("V-15 a person connects the Telegram from the link and keeps a Telegram choice after reloading", async ({ page, seed, signInAs }) => {
  const person = await seed.user();
  await signInAs(page, person);
  await page.goto("/settings/notifications");
  const completed = page.getByRole("switch", { name: "Telegram, Etapa concluída" });
  await expect(completed).toBeDisabled();
  await page.getByRole("button", { name: "Conectar Telegram" }).click();
  const link = page.getByRole("link", { name: BOT_LINK });
  await expect(link).toBeVisible();
  await sendStartToBot((await link.getAttribute("href")) ?? "", "ana");
  await expect(page.getByText("Conectado como @ana")).toBeVisible(WITHIN_TWENTY_SECONDS);
  await expect(page.getByRole("switch", { name: "Telegram, Receber avisos" })).toBeChecked();
  await expect(completed).toBeEnabled();
  await expect(completed).toBeChecked();
  await completed.click();
  await expect(completed).not.toBeChecked();
  await expect(completed).toBeEnabled();
  await page.reload();
  await expect(completed).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "Telegram, Esperando você" })).toBeChecked();
  await expect(page.getByRole("switch", { name: "E-mail, Etapa concluída" })).toBeChecked();
  await expect(page.getByText("Conectado como @ana")).toBeVisible();
});
