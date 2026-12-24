import { e2eAuthSecret, e2eDatabaseUrl, e2eEmailSender, e2eRepositoryTokenKey, e2eResendApiKey, e2eTelegramBotToken, e2eTelegramBotUsername, fakeGithubUrl, fakeResendUrl, fakeTelegramUrl } from "./environment";
import { terminalStateDirectory } from "./sessionFiles";
import { sessionScriptDirectory } from "./sessionScript";

export const E2E_NEXT_DIST_DIR = ".next-e2e";
const E2E_REACT_STRICT_MODE = "off";
const FAKE_AGENT_LOGIN_STATE = "logged_in";
const E2E_GITHUB_OAUTH_CLIENT_ID = "e2e-github-client";
const E2E_GITHUB_OAUTH_CLIENT_SECRET = "e2e-github-client-secret";

export function e2eServerEnvironment(baseURL: string): Record<string, string> {
  if (!e2eDatabaseUrl || !e2eAuthSecret || !e2eRepositoryTokenKey) return terminalEnvironment();
  return {
    ...terminalEnvironment(),
    DATABASE_URL: e2eDatabaseUrl,
    BETTER_AUTH_SECRET: e2eAuthSecret,
    BETTER_AUTH_URL: baseURL,
    GITHUB_REPOSITORY_TOKEN_KEY: e2eRepositoryTokenKey,
    GITHUB_REPOSITORY_CLIENT_ID: E2E_GITHUB_OAUTH_CLIENT_ID,
    GITHUB_REPOSITORY_CLIENT_SECRET: E2E_GITHUB_OAUTH_CLIENT_SECRET,
    FLOW_DEV_GITHUB_API_URL: fakeGithubUrl,
    FLOW_DEV_NEXT_DIST_DIR: E2E_NEXT_DIST_DIR,
    FLOW_DEV_REACT_STRICT_MODE: E2E_REACT_STRICT_MODE,
    RESEND_API_KEY: e2eResendApiKey,
    NOTIFICATION_EMAIL_FROM: e2eEmailSender,
    RESEND_API_URL: fakeResendUrl,
    TELEGRAM_BOT_TOKEN: e2eTelegramBotToken,
    TELEGRAM_BOT_USERNAME: e2eTelegramBotUsername,
    TELEGRAM_API_URL: fakeTelegramUrl,
  };
}

function terminalEnvironment() {
  return { FLOW_DEV_TERMINAL_ENABLED: "true", FLOW_DEV_SESSION_FAKE_SCRIPT: sessionScriptDirectory, XDG_STATE_HOME: terminalStateDirectory, FLOW_DEV_AGENT_LOGIN_FAKE: FAKE_AGENT_LOGIN_STATE };
}
