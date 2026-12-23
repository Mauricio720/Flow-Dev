import { execFile } from "node:child_process";
import { buildAgentEnvironment } from "../agents/agentEnvironment";

const DEFAULT_TIMEOUT_MS = 10_000;
const COMMAND_NOT_RUNNABLE_EXIT = 127;
const MISSING_COMMAND_CODES: unknown[] = ["ENOENT", COMMAND_NOT_RUNNABLE_EXIT];

export class PopplerMissingError extends Error {}

type PopplerOptions = { stdin?: Uint8Array; timeoutMs?: number; signal?: AbortSignal };

export function runPoppler(command: string, args: string[], options: PopplerOptions = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(command, args, { timeout: options.timeoutMs ?? DEFAULT_TIMEOUT_MS, signal: options.signal, env: buildAgentEnvironment(process.env) }, (error, stdout) => {
      if (!error) return resolve(stdout);
      reject(MISSING_COMMAND_CODES.includes(error.code) ? new PopplerMissingError(command) : error);
    });
    child.stdin?.on("error", () => undefined);
    child.stdin?.end(options.stdin);
  });
}
