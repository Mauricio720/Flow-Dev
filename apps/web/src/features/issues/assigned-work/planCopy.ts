export const PLAN_HEADING = "Plano de execução";
export const PLAN_LIST_LABEL = "Sessões do plano";
export const NO_SESSIONS_TEXT = "Nenhuma sessão ainda. Crie a primeira abaixo ou monte o plano de uma vez.";
export const NO_SESSIONS_READER_TEXT = "Nenhuma sessão ainda.";
export const NEW_SESSION_HINT = "ou solte tarefas aqui para criar uma com elas";
export const SESSION_OPTIONS_LABEL = "Opções";
export const CHANGE_CHOICE_LABEL = "Alterar";
export const REBUILD_LABEL = "Refazer sessões";
export const SHORTCUTS_LABEL = "Atalhos do plano";
export const SHORTCUT_ALL_IN_ONE = "Todas numa sessão";
export const SHORTCUT_ONE_PER_TASK = "Uma sessão por tarefa";
export const SHORTCUT_SAME_MODEL = "Mesmo modelo para todas";
export const APPLY_LABEL = "Aplicar";
export const SAVE_LABEL = "Salvar";
export const SAVING_LABEL = "Salvando…";
export const RELOAD_LABEL = "Recarregar o plano";
export const NEW_SESSION_LABEL = "Nova sessão";
export const EMPTY_SESSION_TEXT = "Sem tarefas. Marque tarefas na lista e use Mover para…, ou arraste-as para cá.";
export const REMOVE_FROM_SESSION_LABEL = "Remover da sessão";
export const REMOVE_SESSION_LABEL = "Remover sessão";
export const MOVE_UP_LABEL = "Subir";
export const MOVE_DOWN_LABEL = "Descer";
export const CANCEL_LABEL = "Cancelar";
export const STALE_NOTICE = "As tarefas mudaram desde que o plano foi salvo. Revise o plano.";
export const PLAN_LOAD_FAILED = "Não foi possível carregar o plano agora. Tentaremos de novo.";
export const PLAN_SAVE_FAILED = "Não foi possível salvar o plano agora. Tente de novo.";
export const STARTED_NOTE = "iniciada";
export const BUILD_PLAN_LABEL = "Montar";
export const UNSAVED_NOTE = "Alterações não salvas";
export const sessionCountText = (count: number) => `${count} ${count === 1 ? "sessão" : "sessões"}`;

export const sessionTitle = (position: number) => `Sessão ${position}`;

export const sessionOptionsLabel = (position: number) => `${SESSION_OPTIONS_LABEL} da Sessão ${position}`;
export const changeChoiceLabel = (position: number) => `${CHANGE_CHOICE_LABEL} o agente da Sessão ${position}`;
export const rebuildText = (count: number) => (count === 1 ? "1 sessão não iniciada será refeita. A divisão de tarefas e as condições atuais se perdem." : `${count} sessões não iniciadas serão refeitas. A divisão de tarefas e as condições atuais se perdem.`);
export const orderConflictText = (task: string, dependency: string) => `A tarefa ${task} depende da ${dependency}, que está numa sessão posterior.`;

export const START_LABEL = "Iniciar";
export const START_ANYWAY_LABEL = "Iniciar mesmo assim";
export const START_AGAIN_LABEL = "Iniciar de novo";
export const CONTINUE_LABEL = "Continuar";
export const READY_STATE = "Pronta";
export const RUNNING_STATE = "Em execução";
export const DONE_STATE = "Concluída";
export const EMPTY_STATE = "Sem tarefas";
export const AFTER_LEGEND = "Começa depois de";
export const NO_SESSION_PLACE = "sem sessão";
export const afterText = (sessions: string[]) => `${AFTER_LEGEND}: ${sessions.join(", ")}`;
export const waitTasksText = (numbers: string[], places: string) => `Aguarda ${numbers.length === 1 ? "a tarefa" : "as tarefas"} ${numbers.join(", ")} (${places})`;

export const forceConfirmText = (waits: string[]) => `A sessão depende de tarefas ou sessões não concluídas: ${waits.join(", ")}. Iniciar mesmo assim?`;
export const forcedNoteText = (by: string, time: string) => `Iniciada com dependências abertas por ${by} às ${time}`;
export const unfinishedText = (count: number) => `${count} ${count === 1 ? "tarefa não concluída" : "tarefas não concluídas"}`;
export const blockedStateText = (waiting: string[]) => `Bloqueada: aguardando ${waiting.join(", ")}`;
export const endedStateText = (unfinished: string) => `Encerrada · ${unfinished}`;
export const interruptedStateText = (unfinished: string) => `Interrompida · ${unfinished}`;

const ROOT_FOLDER_NAME = "a raiz do repositório";
const folderName = (folder: string) => (folder === "" ? ROOT_FOLDER_NAME : folder);

export const folderChangeText = (from: string, to: string) => `O plano foi montado para as tarefas de ${folderName(from)}, mas o conjunto de tarefas ativo agora está em ${folderName(to)}. As sessões já iniciadas continuam no histórico, mas saem do plano.`;
export const adoptFolderLabel = (to: string) => `Usar as tarefas de ${folderName(to)}`;
