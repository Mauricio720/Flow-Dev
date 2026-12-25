import type { RouterOutputs } from "@flow-dev/api";

type View = RouterOutputs["comprehension"]["view"];
type Failure = NonNullable<NonNullable<View["request"]>["reason"]>;
type Blocked = NonNullable<View["source"]["blocked"]>;
type Stage = NonNullable<NonNullable<View["request"]>["stage"]>;

export const FAILURE_TEXT: Record<Failure, string> = {
  agent_unavailable: "O agente escolhido não está disponível nesta máquina. Confira a instalação e o login.",
  usage_limit: "O limite de uso da assinatura acabou.",
  timeout: "A geração passou do tempo máximo.",
  invalid_output: "A resposta da IA veio em um formato inválido.",
  composition_invalid: "A explicação montada não passou na conferência.",
  low_fidelity: "A análise não ficou fiel à fonte",
  provider_failed: "O agente terminou com erro.",
  interrupted: "O serviço de agentes parou durante a geração.",
  image_missing: "O agente não entregou a imagem.",
};
export const BLOCKED_TEXT: Record<Blocked, string> = { too_large: "Este arquivo passa de 200 KB.", empty: "Este arquivo está vazio.", not_text: "Este arquivo não é texto." };
export const UNREAD_REASON_TEXT: Record<string, string> = { count_limit: "passou do limite de 20 referências", outside: "está fora do projeto", outside_skill: "está fora da pasta da skill", unsupported: "formato que não é lido", missing: "arquivo não encontrado", size_limit: "passa do limite de 200 KB", unreadable: "não foi possível ler", second_level: "referência de segundo nível" };

export const GENERATE = "Gerar";
export const REGENERATE = "Gerar de novo";
export const UPDATE = "Atualizar";
export const RETRY = "Tentar de novo";
export const CANCEL = "Cancelar";
export const LOADING = "Carregando…";
export const RELOAD = "Recarregar";
export const ACTION_FAILED = "Não foi possível concluir. Tente de novo.";
export const ACTIONS_LABEL = "Estado e ações da experiência";
export const NO_EXPERIENCE = "Sem experiência";
export const GENERATING = "Em geração";
export const QUEUED_DETAIL = "Na fila";
export const RUNNING_DETAIL = "Gerando agora";
export const SOURCE_CHANGED = "A fonte mudou";
export const READY = "Pronta";
export const FAILED = "Falhou";
export const NEWER_VERSION = "Gerada em uma versão mais nova do Flow Dev";
export const LEGACY_NOTICE = "Gerada na versão anterior";
export const PARTIAL_NOTICE = "Leitura parcial: as afirmações conferidas, sem a explicação montada.";
export const STAGE_TEXT: Record<Stage, string> = { reading: "Lendo a fonte", composing: "Montando a explicação" };
export const STAGE_FAILURE_PREFIX: Record<Stage, string> = { reading: "Na leitura da fonte:", composing: "Ao montar a explicação:" };
export const ILLUSTRATION_CANCELLED = "A ilustração foi cancelada.";
export const EXPERIENCE_LABEL = "Experiência";
export const SOURCE_LABEL = "Fonte";
export const SOURCE_PANEL_DESCRIPTION = "Texto original, sem alterações.";
export const GENERATED_SOURCE_DESCRIPTION = "Texto que gerou a experiência mostrada.";
export const UNCOVERED_LABEL = "Não coberto";
export const UNREAD_LABEL = "Referências não lidas";
export const MISSING_ROLES_LABEL = "Não encontrado";
export const MISSING_ROLE_TEXT = "A análise não encontrou isto na fonte";
export const CITES_LABEL = "Cita";
export const CITED_BY_LABEL = "Citado por";
export const RELATIONS_LABEL = "Relações";

export const stalledText = (machine: string) => `O serviço de agentes da máquina ${machine} pode estar parado`;
export const discardedText = (count: number) => count === 1 ? "1 afirmação descartada" : `${count} afirmações descartadas`;
