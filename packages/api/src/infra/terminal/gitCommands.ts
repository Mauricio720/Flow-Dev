import { execFile } from "node:child_process";

export const GIT_TIMEOUT_MS = 10_000;
const GIT_MAX_BUFFER_BYTES = 1024 * 1024;
const GIT_LISTING_MAX_BUFFER_BYTES = 64 * 1024 * 1024;
const GIT_FIXED_ARGUMENTS = ["-c", "core.fsmonitor=false"];

export type GitResult = { ok: true; stdout: string } | { ok: false; stdout: string; stderr: string; exitCode?: number; timedOut?: boolean };

type Execution = { timeout: number; maxBuffer: number; input?: string; extraEnv?: Partial<NodeJS.ProcessEnv> };

export function runGit(directory: string, args: string[], timeoutMs = GIT_TIMEOUT_MS, extraEnv: Partial<NodeJS.ProcessEnv> = {}): Promise<GitResult> {
  return execute(directory, args, { timeout: timeoutMs, maxBuffer: GIT_MAX_BUFFER_BYTES, extraEnv });
}

export function runGitWithInput(directory: string, args: string[], input: string): Promise<GitResult> {
  return execute(directory, args, { timeout: GIT_TIMEOUT_MS, maxBuffer: GIT_MAX_BUFFER_BYTES, input });
}

export function runGitListing(directory: string, args: string[], extraEnv: Partial<NodeJS.ProcessEnv> = {}): Promise<GitResult> {
  return execute(directory, args, { timeout: GIT_TIMEOUT_MS, maxBuffer: GIT_LISTING_MAX_BUFFER_BYTES, extraEnv });
}

function execute(directory: string, args: string[], { input, extraEnv, ...limits }: Execution): Promise<GitResult> {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extraEnv, GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" };
  delete env.LD_PRELOAD;
  const options = { ...limits, shell: false, env };
  return new Promise((resolve) => {
    let inputError: Error | undefined;
    const child = execFile("git", [...GIT_FIXED_ARGUMENTS, "-C", directory, ...args], options, (error, stdout, stderr) => {
      if (error) return resolve({ ok: false, stdout: String(stdout), stderr: String(stderr).trim(), exitCode: typeof error.code === "number" ? error.code : undefined, timedOut: error.code === "ETIMEDOUT" || error.killed && error.signal === "SIGTERM" });
      resolve(inputError ? { ok: false, stdout: String(stdout), stderr: inputError.message } : { ok: true, stdout: String(stdout) });
    });
    if (input === undefined) return;
    child.stdin?.on("error", (error) => { inputError = error; });
    child.stdin?.end(input);
  });
}
