import { CLEAN_REPORT, REGRESSION_FOLDER } from "./regressionCycleScripts";
import type { SessionScriptStep } from "./sessionScript";
import { TASKS_FOLDER } from "./taskPlanScripts";

const REVIEW_REPORT_PATH = `${TASKS_FOLDER}/reviews/review-001.md`;
const REVIEW_STAGE_PATH = `${TASKS_FOLDER}/reviews/etapa.md`;
const CAVEATS_REPORT = "---\nlotes: 0\n---\n\n# Revisão do login\n\n**Veredito:** APROVADO COM RESSALVAS\n";
const REGRESSION_REPORT_PATH = `${REGRESSION_FOLDER}/regressao/2026-12-26-rodada-1.md`;
const REGRESSION_STAGE_PATH = `${REGRESSION_FOLDER}/regressao/etapa.md`;

export const REGRESSION_RUNNING_TEXT = "Rodando a suíte da Regressão.";

const write = (path: string, content: string): SessionScriptStep => ({ kind: "write_file", path, content });
const finish = (text: string): SessionScriptStep[] => [{ kind: "text", text }, { kind: "end_turn" }, { kind: "wait_message" }];

export const CAVEATS_REVIEW_SCRIPT: SessionScriptStep[] = [
  write(REVIEW_REPORT_PATH, CAVEATS_REPORT),
  write(REVIEW_STAGE_PATH, `etapa: ressalvas\nrelatorio: ${REVIEW_REPORT_PATH}\n`),
  ...finish("Revisão com ressalvas."),
];

export const APPROVED_REGRESSION_SCRIPT: SessionScriptStep[] = [
  write(REGRESSION_REPORT_PATH, CLEAN_REPORT),
  write(REGRESSION_STAGE_PATH, `etapa: aprovada\nrelatorio: ${REGRESSION_REPORT_PATH}\n`),
  ...finish("Regressão aprovada."),
];

export const OPEN_REGRESSION_SCRIPT: SessionScriptStep[] = [
  { kind: "text", text: REGRESSION_RUNNING_TEXT },
  { kind: "wait_message" },
];

export const MANUAL_TEST_IDLE_SCRIPT: SessionScriptStep[] = finish("Sem instruções de teste manual.");
