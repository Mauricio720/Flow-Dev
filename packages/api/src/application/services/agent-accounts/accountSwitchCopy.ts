export const SWITCH_OLD_NOTE = "O limite de uso da conta foi atingido. A sessão continua em outra conta, numa sessão nova.";
export const SWITCH_SUCCESSOR_NOTE = "Continuação de uma sessão que atingiu o limite de uso.";

export function switchNoticeDetail(input: { fromLabel: string; toLabel: string }) {
  return `a conta ${input.fromLabel} atingiu o limite; o trabalho continua na conta ${input.toLabel}`;
}
