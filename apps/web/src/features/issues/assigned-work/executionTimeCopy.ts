import type { ExecutionTimeView } from "./publicationContract";
import { MANUAL_TEST_TAB_LABEL, PLANNING_TAB_LABEL, PUBLICATION_TAB_LABEL, QA_TAB_LABEL, REGRESSION_TAB_LABEL, REVIEW_TAB_LABEL, SPEC_TAB_LABEL, TASKS_TAB_LABEL } from "./stageTabs";

export const EXECUTION_TIME_HEADING = "Tempo de execução";
export const EXECUTION_TIME_NOTE = "Soma do tempo em que os agentes trabalharam, sem as esperas e pausas.";
export const EXECUTION_TIME_LOADING = "Calculando o tempo de execução…";
export const EXECUTION_TIME_FAILED = "Não foi possível carregar o tempo de execução agora. Tentaremos de novo.";
export const TIME_NOT_RECORDED = "Tempo não registrado";
export const PARTIAL_TIME_SUFFIX = "até agora";
const UNDER_ONE_MINUTE = "menos de 1 min";
const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

type TimeStage = ExecutionTimeView["stages"][number]["stage"];

export const TIME_STAGE_LABEL: Record<TimeStage, string> = {
  planning: PLANNING_TAB_LABEL,
  spec: SPEC_TAB_LABEL,
  direct_execution: "Execução direta",
  tasks: TASKS_TAB_LABEL,
  review: REVIEW_TAB_LABEL,
  qa: QA_TAB_LABEL,
  manual_test: MANUAL_TEST_TAB_LABEL,
  regression: REGRESSION_TAB_LABEL,
  publication: PUBLICATION_TAB_LABEL,
};

export function durationText(ms: number) {
  const totalMinutes = Math.floor(ms / MS_PER_MINUTE);
  if (totalMinutes < 1) return UNDER_ONE_MINUTE;
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR);
  const minutes = totalMinutes % MINUTES_PER_HOUR;
  if (hours === 0) return `${minutes} min`;
  return minutes === 0 ? `${hours} h` : `${hours} h ${minutes} min`;
}
