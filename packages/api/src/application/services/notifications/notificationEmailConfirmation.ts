import { escapeEmailHtml } from "./notificationEmailLayout";

export function buildConfirmationEmail({ link }: { link: string }) {
  return { subject: "Confirme seu endereço de e-mail · Flow Dev", html: `<main><p>Confirme seu endereço de e-mail para receber notificações do Flow Dev.</p><p><a href="${escapeEmailHtml(link)}">Confirmar e-mail</a></p></main>`, text: `Confirme seu endereço de e-mail para receber notificações do Flow Dev.\nConfirmar e-mail: ${link}` };
}
