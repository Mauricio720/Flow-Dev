import { TASKS_FOLDER, taskFile } from "./taskPlanScripts";

const TASK_COUNT = 12;
const TASK_NUMBERS = Array.from({ length: TASK_COUNT }, (_unused, index) => String(index + 1).padStart(2, "0"));

const nodeLines = TASK_NUMBERS.flatMap((number) => [`    - id: task_${number}`, `      file: task_${number}.md`]);
const edgeLines = TASK_NUMBERS.slice(1).flatMap((number, index) => [`    - from: task_${TASK_NUMBERS[index]}`, `      to: task_${number}`]);

const MANIFEST = ["---", 'schema_version: "compozy.tasks/v2"', "workflow: login", "graph:", "  nodes:", ...nodeLines, "  edges:", ...edgeLines, "---", "", "# Tarefas: Login", ""].join("\n");

export const LAYOUT_TASK_FILES = [
  { path: `${TASKS_FOLDER}/_tasks.md`, content: MANIFEST },
  ...TASK_NUMBERS.map((number) => ({ path: `${TASKS_FOLDER}/task_${number}.md`, content: taskFile(number, "pending", false) })),
];

export const LAYOUT_SESSION_COUNT = 4;
export const LAYOUT_TASKS_PER_SESSION = TASK_COUNT / LAYOUT_SESSION_COUNT;
