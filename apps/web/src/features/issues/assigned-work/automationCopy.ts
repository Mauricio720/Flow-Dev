import type { AutomationStage } from "./automationContract";

export const AUTOMATION_REGION_LABEL = "Automação";
export const AUTOMATE_LABEL = "Automatizar até a PR";
export const AUTOMATION_START_SUBMIT_LABEL = "Ligar automação";
export const AUTOMATION_EDIT_LABEL = "Alterar";
export const AUTOMATION_EDIT_TITLE = "Alterar a automação";
export const AUTOMATION_EDIT_SUBMIT_LABEL = "Salvar alterações";
export const AUTOMATION_PAUSE_LABEL = "Pausar";
export const AUTOMATION_RESUME_LABEL = "Retomar";
export const AUTOMATION_CANCEL_LABEL = "Cancelar automação";
export const AUTOMATION_CANCEL_CONFIRM = "Cancelar a automação? A etapa em andamento continua como etapa manual.";
export const AUTOMATION_KEEP_LABEL = "Voltar";
export const AUTOMATION_FORM_CANCEL_LABEL = "Fechar";
export const AUTOMATION_RUNNING_PREFIX = "Automação em andamento";
export const AUTOMATION_PAUSED_PREFIX = "Automação pausada";
export const AUTOMATION_ANSWER_HEADLINE = "Aguardando sua resposta";
export const AUTOMATION_DONE_HEADLINE = "PR aberta";
export const AUTOMATION_PR_LINK_LABEL = "Abrir a PR";
export const AUTOMATION_CONVERSATION_LABEL = "Ver conversa";
export const AUTOMATION_MORE_LABEL = "Opções";
export const AUTOMATION_EVENTS_LABEL = "O que aconteceu na automação";
export const AUTOMATION_FAILED = "Não foi possível concluir agora. Tente de novo.";

export const AUTOMATION_STAGE_NAMES: Record<AutomationStage, string> = { execution: "Execução", review: "Revisão", qa: "QA", regression: "Regressão", publication: "Publicação" };
export const AUTOMATION_STAGE_OBJECTS: Record<AutomationStage, string> = { execution: "da Execução", review: "da Revisão", qa: "do QA", regression: "da Regressão", publication: "da Publicação" };

export const roundText = (round: number) => `rodada ${round}`;
export const goToStageLabel = (stage: AutomationStage) => `Ir para a etapa ${AUTOMATION_STAGE_NAMES[stage]}`;
