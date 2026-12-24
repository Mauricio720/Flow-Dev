import { PROVIDER_LABEL } from "@/lib/agentAccounts/accountLabels";
import type { WorkAccountProvider } from "./workAccountsContract";

export const LIMITS_STRIP_LABEL = "Limites das contas em uso";
export const LIMITS_TOGGLE_LABEL = "Ver limites";
export const SESSION_CONSUMPTION_LABEL = "Consumo da sessão";
export const SESSION_LIMITS_HEADING = "Limites da conta";

export function accountInUseText(provider: WorkAccountProvider, label: string) {
  return `${PROVIDER_LABEL[provider]} · ${label}`;
}

export function changeAccountOfText(provider: WorkAccountProvider) {
  return `Trocar conta do ${PROVIDER_LABEL[provider]}`;
}
