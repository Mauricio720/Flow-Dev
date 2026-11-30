import { spawn } from "node:child_process";
import { e2eConfigured } from "./fixtures/environment";
import { e2eServerEnvironment } from "./fixtures/serverEnvironment";

const API_PACKAGE = "../../packages/api";

export function startNotificationWorker(baseURL: string) {
  if (!e2eConfigured) return undefined;
  const environment = { ...process.env, ...e2eServerEnvironment(baseURL), NODE_ENV: "test" };
  const worker = spawn("pnpm", ["--dir", API_PACKAGE, "exec", "tsx", "src/cli/notificationsWorker.ts"], { env: environment as NodeJS.ProcessEnv, stdio: "inherit", detached: true });
  return async () => {
    if (worker.pid) process.kill(-worker.pid, "SIGTERM");
  };
}
