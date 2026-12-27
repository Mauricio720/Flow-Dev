import type { CheckoutProblem, GuideItemView, GuideType } from "./skillHumanContract";

export const PROJECT_GUIDE_SOURCE_TYPE = "project-guide";
export const TITLE = "Skill Human";
export const SUBTITLE = "O que orienta os agentes deste projeto, lido da sua pasta local.";
export const BACK_TO_LIST = "Voltar para a lista";
export const FILE_MISSING = "Este arquivo não existe mais";
export const LOAD_FAILED = "Não foi possível carregar a lista.";
export const RETRY_LOAD = "Tentar de novo";
export const LOADING_LIST = "Carregando…";
export const CONFIGURE_LINK = "Abrir Configurações";
export const PATHS_LABEL = "Caminhos";
export const OTHER_VERSION_PREFIX = "Existe outra versão em";

export const CHECKOUT_TEXT: Record<CheckoutProblem, string> = {
  checkout_missing: "Configure a pasta local deste projeto nesta máquina para ver o que orienta os agentes.",
  checkout_invalid: "A pasta local configurada para este projeto não é mais válida nesta máquina.",
};

export const STATE_TEXT: Record<GuideItemView["state"], string> = { none: "Sem experiência", generating: "Em geração", ready: "Pronta", outdated: "A fonte mudou", failed: "Falhou" };

export const GROUP_TEXT: Record<GuideType, { title: string; empty: string; folders: string }> = {
  instruction: { title: "Instruções", empty: "Nenhuma instrução encontrada", folders: "CLAUDE.md, AGENTS.md e .claude/CLAUDE.md, na raiz e em subpastas" },
  rule: { title: "Rules", empty: "Nenhuma rule encontrada", folders: ".claude/rules/ e .agents/rules/" },
  skill: { title: "Skills", empty: "Nenhuma skill encontrada", folders: ".claude/skills/ e .agents/skills/" },
};

export const searchedText = (folders: string) => `O Flow Dev procura em ${folders}.`;
export const ITEM_NAV_LABEL = "Itens do Skill Human";
