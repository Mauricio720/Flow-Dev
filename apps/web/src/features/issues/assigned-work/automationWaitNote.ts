import type { AutomationData } from "./automationContract";
import type { ExecutionSession } from "./executionContract";

const PLAN_SESSION_PURPOSE: ExecutionSession["purpose"] = "plan_item";
const GENERATION_PURPOSE: ExecutionSession["purpose"] = "generate_tasks";

export const GENERATION_ANSWER_NOTE = "A sessão que gerou as tarefas fez uma pergunta, e o plano espera a resposta. Não peça a implementação nela: quem implementa são as sessões do plano.";
export const GENERATION_WORKING_NOTE = "O plano espera a sessão que gerou as tarefas terminar.";
export const OTHER_ANSWER_NOTE = "Uma sessão fora do plano fez uma pergunta, e o plano espera a resposta.";
export const OTHER_WORKING_NOTE = "O plano espera outra sessão deste trabalho terminar.";

export function automationWaitNote(data: AutomationData | null, sessions: ExecutionSession[]): string | null {
  const automation = data?.automation;
  if (data?.route !== "plan" || automation?.state !== "running" || automation.stage !== "execution") return null;
  const session = sessions.find((candidate) => candidate.id === automation.sessionId);
  if (!session || session.purpose === PLAN_SESSION_PURPOSE) return null;
  if (session.purpose === GENERATION_PURPOSE) return automation.needsAnswer ? GENERATION_ANSWER_NOTE : GENERATION_WORKING_NOTE;
  return automation.needsAnswer ? OTHER_ANSWER_NOTE : OTHER_WORKING_NOTE;
}
