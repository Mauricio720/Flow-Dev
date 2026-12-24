import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { e2eServerEnvironment } from "./serverEnvironment";

const API_PACKAGE = "../../packages/api";
const WORKER_ENTRY = "test/e2e/comprehensionWorker.ts";
const HOST_AGENT_VARIABLES = ["CODEX_HOME", "CLAUDE_CONFIG_DIR"];

async function agentHome(scenario: object) {
  const home = await mkdtemp(join(tmpdir(), "e2e-skill-human-home-"));
  await mkdir(join(home, ".codex"));
  await writeFile(join(home, ".codex", "auth.json"), "{}");
  await writeFile(join(home, "fake-scenario.json"), JSON.stringify(scenario));
  return home;
}

function workerEnvironment(baseURL: string, home: string) {
  const environment: Record<string, string | undefined> = { ...process.env, ...e2eServerEnvironment(baseURL), HOME: home, NODE_ENV: "test" };
  for (const variable of HOST_AGENT_VARIABLES) delete environment[variable];
  return environment as NodeJS.ProcessEnv;
}

export async function startComprehensionWorker(baseURL: string, scenario: object) {
  const home = await agentHome(scenario);
  const cwd = resolve(API_PACKAGE);
  const worker = spawn(join(cwd, "node_modules/.bin/tsx"), [WORKER_ENTRY], { cwd, env: workerEnvironment(baseURL, home), stdio: "inherit", detached: true });
  return async () => {
    if (worker.pid && worker.exitCode === null) process.kill(-worker.pid, "SIGTERM");
    await rm(home, { recursive: true, force: true });
  };
}
