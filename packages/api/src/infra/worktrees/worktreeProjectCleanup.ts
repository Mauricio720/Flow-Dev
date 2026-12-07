import { execFile } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { join } from "node:path";

export const PROJECT_CLEANUP_SCRIPT = "worktree:cleanup";
const CLEANUP_TIMEOUT_MS = 180_000;
const CLEANUP_MAX_BUFFER_BYTES = 1024 * 1024;
const FAILURE_DETAIL_LENGTH = 300;
const RUNNER_BY_LOCKFILE = [["pnpm-lock.yaml", "pnpm"], ["yarn.lock", "yarn"], ["bun.lock", "bun"], ["bun.lockb", "bun"]] as const;
const DEFAULT_RUNNER = "npm";

export type ProjectCleanupResult = { kind: "skipped" } | { kind: "done" } | { kind: "failed"; reason: string };

async function hasCleanupScript(folder: string) {
  try {
    const manifest = JSON.parse(await readFile(join(folder, "package.json"), "utf8")) as { scripts?: Record<string, unknown> };
    return typeof manifest.scripts?.[PROJECT_CLEANUP_SCRIPT] === "string";
  } catch {
    return false;
  }
}

async function runnerOf(folder: string) {
  for (const [lockfile, runner] of RUNNER_BY_LOCKFILE) {
    if (await access(join(folder, lockfile)).then(() => true, () => false)) return runner;
  }
  return DEFAULT_RUNNER;
}

function runScript(folder: string, runner: string): Promise<ProjectCleanupResult> {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.LD_PRELOAD;
  const options = { cwd: folder, timeout: CLEANUP_TIMEOUT_MS, maxBuffer: CLEANUP_MAX_BUFFER_BYTES, shell: false, env };
  return new Promise((resolve) => {
    execFile(runner, ["run", PROJECT_CLEANUP_SCRIPT], options, (error, stdout, stderr) => {
      if (!error) return resolve({ kind: "done" });
      const detail = (String(stderr).trim() || String(stdout).trim() || error.message).slice(-FAILURE_DETAIL_LENGTH);
      resolve({ kind: "failed", reason: detail });
    });
  });
}

export async function runProjectCleanup(folder: string): Promise<ProjectCleanupResult> {
  if (!(await hasCleanupScript(folder))) return { kind: "skipped" };
  return runScript(folder, await runnerOf(folder));
}
