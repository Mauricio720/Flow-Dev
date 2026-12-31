import type { MapRequestSummary } from "../mapContract";

type Reason = NonNullable<MapRequestSummary["reason"]>;
type Provider = MapRequestSummary["provider"];

const AGENT_LABELS = { claude: "Claude Code", codex: "Codex" } as const;
const LOGIN_COMMANDS = { claude: "claude auth login", codex: "codex login" } as const;
const UNKNOWN_AGENT = "o agente do System Design";

export const FINAL_REASONS: string[] = ["map_not_empty"];
export const FAILURE_NOTICE = "Nada mudou no mapa.";

const FAILURES: Record<Reason, (agent: string, login: string) => string> = {
  agent_missing: (agent) => `Não encontrei ${agent} nesta máquina. Instale o programa e tente de novo.`,
  agent_signed_out: (agent, login) => `Falta entrar em ${agent}. ${login} e tente de novo.`,
  usage_limit: (agent) => `O limite de uso de ${agent} acabou. Espere a liberação ou troque o modelo nas Configurações.`,
  model_unavailable: (agent) => `O modelo escolhido não está disponível em ${agent}. Escolha outro nas Configurações.`,
  timeout: (agent) => `O tempo acabou antes de ${agent} responder. Tente um pedido menor.`,
  invalid_output: (agent) => `A resposta de ${agent} veio em um formato que não dá para gravar. Tente de novo.`,
  provider_failed: () => "Não foi possível concluir o pedido. Tente de novo.",
  interrupted: (agent) => `A execução de ${agent} foi interrompida. Tente de novo.`,
  access_lost: () => "O acesso ao repositório foi perdido. Confira a sua permissão no GitHub.",
  repository_archived: () => "O repositório está arquivado, então o mapa não aceita mudanças.",
  map_not_empty: () => "O mapa ganhou itens durante a leitura do projeto, então nada dela foi gravado.",
};

export function failureText(reason: string | null, provider: Provider) {
  const agent = provider ? AGENT_LABELS[provider] : UNKNOWN_AGENT;
  const login = provider ? `No terminal desta máquina, rode \`${LOGIN_COMMANDS[provider]}\`` : "Entre na conta pelo terminal desta máquina";
  const key: Reason = reason && Object.hasOwn(FAILURES, reason) ? reason as Reason : "provider_failed";
  return FAILURES[key](agent, login);
}
