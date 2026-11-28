import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import type { RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import { sessionHook } from "./syntheticHooks";

export type FileStepContext = { cwd: string; claudeSessionId: string; handlers: Pick<RuntimeHandlers, "onHook">; firstMessage?: string };
type FileStep = { path: string; content: string; shell?: boolean; pathFromPrompt?: string };

const PARENT_SEGMENT = "..";
const WRITE_TOOL = "Write";

function insideClone(cwd: string, target: string) {
  const path = relative(cwd, target);
  return path !== "" && !path.startsWith(PARENT_SEGMENT) && !isAbsolute(path);
}

function stepPath(step: FileStep, firstMessage = "") {
  if (!step.pathFromPrompt) return step.path;
  const line = firstMessage.split("\n").find((candidate) => candidate.startsWith(step.pathFromPrompt!));
  return line ? line.slice(step.pathFromPrompt.length).trim() : step.path;
}

export async function writeFileStep(step: FileStep, context: FileStepContext) {
  const path = stepPath(step, context.firstMessage);
  const target = resolve(context.cwd, path);
  if (!insideClone(context.cwd, target)) throw new Error(`O roteiro tentou gravar fora do clone: ${path}`);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, step.content);
  if (step.shell) return;
  const toolInput = { file_path: target, content: step.content };
  const toolResponse = { type: "create", filePath: target, content: step.content };
  context.handlers.onHook(sessionHook(context, { hook_event_name: "PostToolUse", tool_name: WRITE_TOOL, tool_input: toolInput, tool_response: toolResponse }));
}
