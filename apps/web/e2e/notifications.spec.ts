import { randomUUID } from "node:crypto";
import { confirmationLinkSentTo } from "./fixtures/fakeResend";
import { expect, test } from "./fixtures";

// chrome-headless-shell reports Notification.permission as "denied" even after grantPermissions.
test.use({ channel: "chromium" });

test("V-14 a person registers an address, confirms it from the e-mail link and keeps a switch off after reloading", async ({ page, seed, signInAs }) => {
  const person = await seed.user();
  const project = await seed.project({ label: "Avisos", assignedTo: [person] });
  const address = `e2e-${randomUUID().slice(0, 8)}@exemplo.com`;
  await signInAs(page, person);
  await page.goto(`/projects/${project.id}`);
  await page.getByRole("link", { name: "Notificações", exact: true }).click();
  await expect(page).toHaveURL(/\/settings\/notifications$/);
  await page.getByLabel("E-mail para notificações").fill(address);
  await page.getByRole("button", { name: "Enviar link de confirmação" }).click();
  await expect(page.getByText("Aguardando confirmação")).toBeVisible();
  await expect(page.getByText(`Enviamos um link de confirmação para ${address}`)).toBeVisible();
  const link = await confirmationLinkSentTo(address);
  await page.goto(link);
  await expect(page.getByRole("status").filter({ hasText: "E-mail confirmado" })).toBeVisible();
  await page.getByRole("link", { name: "Ir para Notificações" }).click();
  await expect(page.getByText(`Os e-mails serão enviados para ${address}.`)).toBeVisible();
  await page.getByRole("switch", { name: "E-mail, Falhas" }).click();
  await expect(page.getByRole("switch", { name: "E-mail, Falhas" })).not.toBeChecked();
  await page.reload();
  await expect(page.getByRole("switch", { name: "E-mail, Falhas" })).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "E-mail, Esperando você" })).toBeChecked();
});

test("V-11a a person turns the alert sound off and the choice survives a reload", async ({ page, seed, signInAs }) => {
  const person = await seed.user();
  await signInAs(page, person);
  await page.goto("/settings/notifications");
  const sound = page.getByRole("switch", { name: "Tocar som" });
  await expect(sound).toBeChecked();
  await sound.click();
  await expect(sound).not.toBeChecked();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Tocar som" })).not.toBeChecked();
  await expect(page.getByRole("switch", { name: "Destacar a aba" })).toBeChecked();
});

test("V-11b a browser that allows notifications is reported as allowed", async ({ context, page, seed, signInAs }) => {
  await context.grantPermissions(["notifications"]);
  const person = await seed.user();
  await signInAs(page, person);
  await page.goto("/settings/notifications");
  await expect(page.getByText("Notificações do navegador permitidas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Permitir notificações do navegador" })).toHaveCount(0);
});
