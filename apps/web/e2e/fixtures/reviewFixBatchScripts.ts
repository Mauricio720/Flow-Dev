import type { SessionScriptStep } from "./sessionScript";
import { MANIFEST, TASKS_FOLDER, taskFile } from "./taskPlanScripts";

const REVIEWS_FOLDER = `${TASKS_FOLDER}/reviews`;
const STAGE_PATH = `${REVIEWS_FOLDER}/etapa.md`;
const FIRST_REPORT = `${REVIEWS_FOLDER}/review-001.md`;
const SECOND_REPORT = `${REVIEWS_FOLDER}/review-002.md`;

export const COMPLETED_TASK_FILES = [{ path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST }, { path: `${TASKS_FOLDER}/task_01.md`, content: taskFile("01", "completed", true) }, { path: `${TASKS_FOLDER}/task_02.md`, content: taskFile("02", "completed", true) }];

const REJECTED_REPORT = [
  "# Revisão do login",
  "",
  "**Veredito:** REPROVADO",
  "",
  "## Prompt de correção",
  "",
  "| Lote | Tipo | Complexidade | Achados | Tarefas | Depende de |",
  "|---|---|---|---|---|---|",
  "| 1 | backend | medium | Validar o e-mail no serviço | task_01 | — |",
  "| 2 | refactor | low | Extrair a regra de senha | task_02 | — |",
  "",
].join("\n");

const write = (path: string, content: string): SessionScriptStep => ({ kind: "write_file", path, content });

export const FIX_BATCH_REVIEW_SCRIPT: SessionScriptStep[] = [
  write(FIRST_REPORT, REJECTED_REPORT),
  write(STAGE_PATH, `etapa: execute\nrelatorio: ${FIRST_REPORT}\n`),
  { kind: "text", text: "Revisão reprovada com dois lotes." },
  { kind: "end_turn" },
  { kind: "wait_message" },
  write(SECOND_REPORT, "# Revisão do login\n\n**Veredito:** APROVADO\n"),
  write(STAGE_PATH, `etapa: aprovada\nrelatorio: ${SECOND_REPORT}\n`),
  { kind: "text", text: "Revisão aprovada." },
  { kind: "end_turn" },
];

export function fixBatchScript(batchNumber: number): SessionScriptStep[] {
  return [
    { kind: "text", text: `Corrigindo o lote ${batchNumber}.` },
    { kind: "wait_message" },
    write(STAGE_PATH, `etapa: review\nlote: ${batchNumber}\n`),
    { kind: "text", text: `Lote ${batchNumber} corrigido.` },
    { kind: "end_turn" },
  ];
}
