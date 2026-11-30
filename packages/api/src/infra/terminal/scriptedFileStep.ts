import { mkdir, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve } from "node:path";
import type { RuntimeHandlers } from "../../application/terminal/agentSessionRuntime";
import { sessionHook } from "./syntheticHooks";

export type FileStepContext = { cwd: string; claudeSessionId: string; handlers: Pick<RuntimeHandlers, "onHook">; firstMessage?: string };
type FileStep = { path: string; content: string; shell?: boolean; pathFromPrompt?: string; encoding?: "utf8" | "base64" };

const PARENT_SEGMENT = "..";
const WRITE_TOOL = "Write";
const BASE64_ENCODING = "base64";
const TEXT_ENCODING = "utf8";
const BASE64_BODY = /^[A-Za-z0-9+/]+={0,2}$/;
const BASE64_BLOCK_LENGTH = 4;

function insideClone(cwd: string, target: string) {
  const path = relative(cwd, target);
  return path !== "" && !path.startsWith(PARENT_SEGMENT) && !isAbsolute(path);
}

function stepPath(step: FileStep, firstMessage = "") {
  if (!step.pathFromPrompt) return step.path;
  const line = firstMessage.split("\n").find((candidate) => candidate.startsWith(step.pathFromPrompt!));
  return line ? line.slice(step.pathFromPrompt.length).trim() : step.path;
}

function bytesOf(step: FileStep, path: string): string | Buffer {
  const encoding = step.encoding ?? TEXT_ENCODING;
  if (encoding === TEXT_ENCODING) return step.content;
  if (encoding !== BASE64_ENCODING) throw new Error(`O roteiro usou uma codificação desconhecida em ${path}: ${String(encoding)}`);
  if (!BASE64_BODY.test(step.content) || step.content.length % BASE64_BLOCK_LENGTH !== 0) throw new Error(`O roteiro trouxe base64 inválido em ${path}`);
  return Buffer.from(step.content, BASE64_ENCODING);
}

export async function writeFileStep(step: FileStep, context: FileStepContext) {
  const path = stepPath(step, context.firstMessage);
  const target = resolve(context.cwd, path);
  if (!insideClone(context.cwd, target)) throw new Error(`O roteiro tentou gravar fora do clone: ${path}`);
  const bytes = bytesOf(step, path);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, bytes);
  if (step.shell || step.encoding === BASE64_ENCODING) return;
  const toolInput = { file_path: target, content: step.content };
  const toolResponse = { type: "create", filePath: target, content: step.content };
  context.handlers.onHook(sessionHook(context, { hook_event_name: "PostToolUse", tool_name: WRITE_TOOL, tool_input: toolInput, tool_response: toolResponse }));
}
