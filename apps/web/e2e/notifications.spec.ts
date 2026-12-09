import { randomUUID } from "node:crypto";
import { confirmationLinkSentTo } from "./fixtures/fakeResend";
import { expect, test } from "./fixtures";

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
