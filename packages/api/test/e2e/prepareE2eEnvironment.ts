import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { prepareE2eDatabase } from "./e2eDatabase";

const E2E_ENV_FILE = new URL("../../../../apps/web/.env.e2e", import.meta.url);
const SECRET_BYTES = 32;
const DEFAULT_BASE_URL = "http://127.0.0.1:3100";
const DEFAULT_FAKE_GITHUB_PORT = "3199";
const DEFAULT_FAKE_RESEND_PORT = "3198";
const E2E_RESEND_API_KEY = "e2e-resend-key";
const DEFAULT_FAKE_TELEGRAM_PORT = "3197";
const E2E_TELEGRAM_BOT_TOKEN = "e2e-telegram-token";
const E2E_TELEGRAM_BOT_USERNAME = "flow_dev_e2e_bot";
const E2E_EMAIL_SENDER = "Flow Dev <notificacoes@flowdev.test>";
const E2E_DESKTOP_LAUNCHER_LOG = "FLOW_DEV_E2E_DESKTOP_LAUNCHER_LOG";

function previousEnvironment(): Record<string, string | undefined> {
  return existsSync(E2E_ENV_FILE) ? parseEnv(readFileSync(E2E_ENV_FILE, "utf8")) : {};
}

function secret() {
  return randomBytes(SECRET_BYTES).toString("base64url");
}

function telegramEnvironment(port: string) {
  return { E2E_FAKE_TELEGRAM_PORT: port, TELEGRAM_BOT_TOKEN: E2E_TELEGRAM_BOT_TOKEN, TELEGRAM_BOT_USERNAME: E2E_TELEGRAM_BOT_USERNAME, TELEGRAM_API_URL: `http://127.0.0.1:${port}` };
}

function e2eEnvironment(databaseUrl: string) {
  const previous = previousEnvironment();
  const fakeResendPort = previous.E2E_FAKE_RESEND_PORT ?? DEFAULT_FAKE_RESEND_PORT;
  return {
    E2E_DATABASE_URL: databaseUrl,
    E2E_AUTH_SECRET: previous.E2E_AUTH_SECRET ?? secret(),
    E2E_REPOSITORY_TOKEN_KEY: previous.E2E_REPOSITORY_TOKEN_KEY ?? secret(),
    E2E_BASE_URL: previous.E2E_BASE_URL ?? DEFAULT_BASE_URL,
    E2E_FAKE_GITHUB_PORT: previous.E2E_FAKE_GITHUB_PORT ?? DEFAULT_FAKE_GITHUB_PORT,
    E2E_FAKE_RESEND_PORT: fakeResendPort,
    RESEND_API_KEY: E2E_RESEND_API_KEY,
    NOTIFICATION_EMAIL_FROM: E2E_EMAIL_SENDER,
    RESEND_API_URL: `http://127.0.0.1:${fakeResendPort}`,
    ...telegramEnvironment(previous.E2E_FAKE_TELEGRAM_PORT ?? DEFAULT_FAKE_TELEGRAM_PORT),
    [E2E_DESKTOP_LAUNCHER_LOG]: previous[E2E_DESKTOP_LAUNCHER_LOG] ?? join(tmpdir(), "flow-dev-e2e-desktop-launcher.jsonl"),
  };
}

async function main() {
  const databaseUrl = await prepareE2eDatabase();
  const environment = e2eEnvironment(databaseUrl);
  const launcherLog = environment[E2E_DESKTOP_LAUNCHER_LOG];
  mkdirSync(dirname(launcherLog), { recursive: true, mode: 0o700 });
  writeFileSync(launcherLog, "", { mode: 0o600 });
  const lines = Object.entries(environment).map(([name, value]) => `${name}=${value}`);
  writeFileSync(E2E_ENV_FILE, `${lines.join("\n")}\n`, { mode: 0o600 });
  console.log(`Banco E2E recriado e migrado: ${new URL(databaseUrl).pathname.slice(1)}`);
  console.log(`Ambiente escrito em ${fileURLToPath(E2E_ENV_FILE)}`);
  console.log("Rode: pnpm --dir apps/web test:e2e [arquivo.spec.ts]");
}

await main();
