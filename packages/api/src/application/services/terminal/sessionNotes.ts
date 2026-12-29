import { SWITCH_OLD_NOTE } from "../agent-accounts/accountSwitchCopy";
import { isUsageLimitNote } from "./usageLimitNote";

export const INTERRUPTED_BY_PERSON_NOTE = "Interrompido por você";
export const ENDED_BY_PERSON_NOTE = "Você encerrou a sessão.";
export const RESUME_FAILED_NOTE = "Não foi possível retomar a conversa. Abra uma nova sessão.";
export const RESUME_FAILED_REASON = "resume_failed";
export const PREPARING_DOCUMENT_NOTE = "Preparando a experiência do documento. A sessão volta para você quando ela estiver pronta.";
const INTERRUPTED_AT_PREFIX = "Sessão interrompida às";
const NOTE_TIME_ZONE = "America/Sao_Paulo";

const timeFormat = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: NOTE_TIME_ZONE });

export function interruptedAtNote(at: Date): string {
  return `${INTERRUPTED_AT_PREFIX} ${timeFormat.format(at)}. Envie uma mensagem para retomar.`;
}

export function isInterruptionNote(content: string) {
  return isUsageLimitNote(content) || content === SWITCH_OLD_NOTE || content === INTERRUPTED_BY_PERSON_NOTE || content.startsWith(INTERRUPTED_AT_PREFIX);
}
