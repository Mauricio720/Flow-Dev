import { readFile } from "node:fs/promises";
import type { SessionScriptStep } from "./sessionScript";
import { TASKS_FOLDER, taskFile } from "./taskPlanScripts";

export const MANUAL_TEST_URL = "http://localhost:3000/settings";
export const MANUAL_TEST_STEPS = ["pnpm install", "pnpm db:migrate", "pnpm dev"];
export const MANUAL_TEST_TASK_NUMBERS = ["01", "02", "03", "04", "05"];
export const LAST_TASK_NUMBER = "05";
const REPORT_PROMPT_PREFIX = "Grave o relatório em: ";
const TASK_NODES = MANUAL_TEST_TASK_NUMBERS.flatMap((number) => [`    - id: task_${number}`, `      file: task_${number}.md`]);
const TASK_EDGES = MANUAL_TEST_TASK_NUMBERS.slice(1).flatMap((number, index) => [`    - from: task_${MANUAL_TEST_TASK_NUMBERS[index]}`, `      to: task_${number}`]);
const MANIFEST = ["---", 'schema_version: "compozy.tasks/v2"', "workflow: login", "graph:", "  nodes:", ...TASK_NODES, "  edges:", ...TASK_EDGES, "---", "", "# Tarefas: Login", ""].join("\n");

export const MANUAL_TEST_TASK_FILES = [
  { path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST },
  ...MANUAL_TEST_TASK_NUMBERS.map((number) => ({ path: `${TASKS_FOLDER}/task_${number}.md`, content: number === LAST_TASK_NUMBER ? taskFile(number, "pending", false) : taskFile(number, "completed", true) })),
];

export const COMPLETE_LAST_TASK: SessionScriptStep[] = [
  { kind: "text", text: "Implementando a última tarefa." },
  { kind: "write_file", path: `${TASKS_FOLDER}/task_${LAST_TASK_NUMBER}.md`, content: taskFile(LAST_TASK_NUMBER, "completed", true) },
  { kind: "end_turn" },
  { kind: "wait_message" },
];

const REPORT = [
  "# Teste manual — Issue #42",
  "## Preparar",
  "```flow-dev-teste-manual",
  `url: ${MANUAL_TEST_URL}`,
  ...MANUAL_TEST_STEPS.map((step) => `- ${step}`),
  "```",
  "## O que testar",
  "A tela de configurações mostra o novo campo.",
  "## Como testar",
  "1. Abra a tela de configurações. Resultado: o novo campo aparece.",
  "## Produção",
  "### Variáveis de ambiente",
  "`E2E_NOVA_CHAVE` usada pela tela de configurações.",
  "### Migrations",
  "0066_manual_test_guides",
  "### Pacotes",
  "Nada",
  "### Outros",
  "Reiniciar o worker de sessões.",
  "",
].join("\n");

export const MANUAL_TEST_SESSION: SessionScriptStep[] = [
  { kind: "text", text: "Escrevendo as instruções de teste." },
  { kind: "write_file", path: ".flow-spec/teste-manual/relatorio.md", pathFromPrompt: REPORT_PROMPT_PREFIX, content: REPORT, shell: true },
  { kind: "end_turn" },
];

type LauncherCall = { folder: string; steps: string[]; url: string | null };

export async function launcherCallsFor(folder: string): Promise<LauncherCall[]> {
  const log = await readFile(process.env.FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG ?? "", "utf8").catch(() => "");
  const calls = log.split("\n").filter(Boolean).map((line) => JSON.parse(line) as LauncherCall);
  return calls.filter((call) => call.folder === folder);
}
