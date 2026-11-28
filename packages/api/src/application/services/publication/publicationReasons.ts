export const NO_REPORT_REASON = "A sessão terminou sem relatório de publicação.";
export const MALFORMED_REPORT_REASON = "O relatório de publicação veio fora do formato.";
export const INVALID_URL_REASON = "O relatório trouxe um link de PR inválido.";
export const SESSION_ENDED_REASON = "A sessão foi encerrada antes de publicar.";
export const REPORT_TRUNCATION_MARKER = "\n[relatório cortado]";
export const PUBLICATION_REPORT_MAX_BYTES = 16_384;
export const PUBLICATION_REASON_MAX_LENGTH = 500;

export function launchFailedReason(detail: string): string {
  return `Não foi possível abrir a sessão de publicação: ${detail}`.slice(0, PUBLICATION_REASON_MAX_LENGTH);
}
