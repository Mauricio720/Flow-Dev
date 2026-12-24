import { access, mkdir, symlink } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import { AgentRunError } from "../../application/agents/localAgentRunner";
import { PROVIDER_INFO, unavailableDetail } from "./agentProviderInfo";

const AUTH_FILE = "auth.json";

export async function requireCodexAuthFile(env: NodeJS.ProcessEnv) {
  const authPath = join(env.CODEX_HOME ?? join(env.HOME ?? homedir(), ".codex"), AUTH_FILE);
  await access(authPath).catch(() => { throw new AgentRunError("not_signed_in", unavailableDetail("codex", PROVIDER_INFO.codex.loginHint)); });
  return authPath;
}

export async function createCodexHome(directory: string, authPath: string) {
  const path = join(directory, "codex-home");
  await mkdir(path);
  await symlink(authPath, join(path, AUTH_FILE));
  return path;
}
