export const MACHINE_NOTICE_LABEL = "Máquina do trabalho";
export const TRANSFER_ACTION_LABEL = "Trazer para esta máquina";
export const TRANSFER_DIALOG_TITLE = "Trazer o trabalho para esta máquina";
export const TRANSFER_CONFIRM_LABEL = "Trazer o trabalho";
export const TRANSFER_CANCEL_LABEL = "Cancelar";
export const TRANSFER_CHECKING_NOTE = "Conferindo o trabalho…";
export const TRANSFER_SENDING_LABEL = "Trazendo o trabalho…";
export const TRANSFER_SENDING_NOTE = "Buscando a branch no GitHub. Pode levar até um minuto.";
export const TRANSFER_FAILED = "Não foi possível trazer o trabalho. Confira a conexão e tente de novo.";
export const CHECKOUT_PENDING_NOTE = "Esta máquina ainda não tem a pasta do projeto. Configure a pasta antes de trazer o trabalho.";
export const SETTINGS_LINK_LABEL = "Configurar a pasta nas Configurações";
export const INTERRUPTED_NOTICE = "A sessão interrompida será encerrada.";
export const WORKTREE_SWITCH_NOTICE = "Este trabalho passará a usar uma worktree.";
export const ACCOUNTS_RESET_NOTICE = "A conta de IA de outra máquina voltará ao login padrão.";
export const WITHOUT_REMOTE_CONFIRMATION = "Trazer sem a branch do GitHub";
export const otherMachineNotice = (name: string) => `Este trabalho está na máquina ${name}.`;
export const otherMachineReaderNote = (name: string) => `Somente leitura nesta máquina. O trabalho está na máquina ${name}.`;
export const uncommittedNotice = (name: string) => `Alterações sem commit ou sem push em ${name} não serão trazidas.`;
export const openSessionBlock = (name: string) => `Há uma sessão aberta em ${name}. Encerre-a antes de trazer o trabalho.`;
export const busyWorkBlock = (name: string, labels: string) => `Há trabalho em andamento em ${name} (${labels}). Encerre-o antes de trazer o trabalho.`;
export const releaseNote = (name: string) => `Se ${name} estiver desligada, a troca é liberada depois de 2 min sem sinal.`;
export const forceConfirmation = (name: string) => `Trazer mesmo com ${name} sem sinal`;
export const missingBranchNotice = (branch: string) => `A branch ${branch} não está no GitHub. A troca usa a branch desta máquina, se houver, ou cria uma a partir do commit atual.`;
export const unavailableBranchNotice = (reason: string) => `Não foi possível consultar a branch no GitHub: ${reason}.`;
export const silentOwnerStopNotice = (name: string) => `${name} não está respondendo. O pedido só é atendido quando ela voltar. Para continuar sem ela, use “${TRANSFER_ACTION_LABEL}” no topo do trabalho.`;
export function silentOwnerNotice(name: string, since: string | null) {
  const silence = since ? `está sem sinal desde ${since}` : "está sem sinal";
  return `${name} ${silence}. Se ela ainda estiver ligada e sem rede, o agente pode continuar alterando arquivos lá até reconectar.`;
}
