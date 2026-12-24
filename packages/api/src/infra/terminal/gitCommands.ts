import { execFile } from "node:child_process";

export const GIT_TIMEOUT_MS = 10_000;
const GIT_MAX_BUFFER_BYTES = 1024 * 1024;
const GIT_FIXED_ARGUMENTS = ["-c", "core.fsmonitor=false"];

export type GitResult = { ok: true; stdout: string } | { ok: false; stderr: string; exitCode?: number; timedOut?: boolean };

export function runGit(directory: string, args: string[], timeoutMs = GIT_TIMEOUT_MS, extraEnv: Partial<NodeJS.ProcessEnv> = {}): Promise<GitResult> {
  const env: NodeJS.ProcessEnv = { ...process.env, ...extraEnv, GIT_TERMINAL_PROMPT: "0", GIT_OPTIONAL_LOCKS: "0" };
  delete env.LD_PRELOAD;
  const options = { timeout: timeoutMs, maxBuffer: GIT_MAX_BUFFER_BYTES, shell: false, env };
  return new Promise((resolve) => {
    execFile("git", [...GIT_FIXED_ARGUMENTS, "-C", directory, ...args], options, (error, stdout, stderr) => {
      resolve(error ? { ok: false, stderr: String(stderr).trim(), exitCode: typeof error.code === "number" ? error.code : undefined, timedOut: error.code === "ETIMEDOUT" || error.killed && error.signal === "SIGTERM" } : { ok: true, stdout: String(stdout) });
    });
  });
}
