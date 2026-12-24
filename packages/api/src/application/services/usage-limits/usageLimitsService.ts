import type { AgentAccountDao } from "../../agent-accounts/agentAccountDao";
import type { AgentAccountRecord } from "../../agent-accounts/agentAccountTypes";
import type { TaskAgentAccountChoice, TaskAgentAccountDao } from "../../agent-accounts/taskAgentAccountDao";
import type { TerminalSessionDao } from "../../database/dao/terminalSessionDao";
import type { SessionHostDao } from "../../terminal/sessionInteractionPorts";
import type { UsageLimitsDao, UsageLimitsRow } from "../../usage-limits/usageLimitsDao";
import type { UsageLimitsState, UsageProvider } from "../../usage-limits/usageLimitsTypes";
import type { WorkAuthorization } from "../assigned-issues/workAuthorization";
import { WorkAccountError } from "../agent-accounts/workAccountService";
import { CODEX_MISSING } from "../terminal/codexCatalogRules";
import { needsLoginState, notInstalledState, stateOfRow } from "./usageLimitsStateView";

const LOGGED_IN_STATUS = "logged_in";

export type UsageLimitsDefaults = Record<UsageProvider, UsageLimitsState>;
export type UsageLimitsServiceDeps = { limits: UsageLimitsDao; accounts: Pick<AgentAccountDao, "listActive" | "findById">; choices: Pick<TaskAgentAccountDao, "projectIdOf" | "choicesOf">; hosts: Pick<SessionHostDao, "codexStatus">; sessions: Pick<TerminalSessionDao, "findById">; authorization: Pick<WorkAuthorization, "requireOperate">; hostId: string };

export class UsageLimitsService {
  constructor(private readonly deps: UsageLimitsServiceDeps) {}

  async forOwner(ownerId: string) {
    const [accounts, rows, installed] = await Promise.all([this.deps.accounts.listActive({ ownerUserId: ownerId, hostId: this.deps.hostId }), this.deps.limits.listForOwner({ ownerId, hostId: this.deps.hostId }), this.codexInstalled()]);
    return { accounts: accounts.map((account) => ({ accountId: account.id, ...accountState(account, rows) })), defaultLogin: defaultLoginOf(rows, installed) };
  }

  async forWork(actorId: string, taskId: string): Promise<UsageLimitsDefaults> {
    const choices = await this.operatorChoices(actorId, taskId);
    const accountIds = choices.map((choice) => choice.accountId);
    const [rows, installed] = await Promise.all([this.deps.limits.listForAccounts({ accountIds, hostId: this.deps.hostId }), this.codexInstalled()]);
    const defaults = defaultLoginOf(rows, installed);
    const stateFor = (provider: UsageProvider) => choiceState({ choice: choices.find((choice) => choice.provider === provider), actorId, rows }) ?? defaults[provider];
    return { claude: stateFor("claude"), codex: stateFor("codex") };
  }

  async forSession(actorId: string, input: { taskId: string; sessionId: string }): Promise<UsageLimitsState | null> {
    await this.requireOperator(actorId, input.taskId);
    const session = await this.deps.sessions.findById(input.sessionId);
    if (session?.taskId !== input.taskId) throw new WorkAccountError("not_found", "Sessão não encontrada.");
    const account = session.agentAccountId ? await this.deps.accounts.findById(session.agentAccountId) : null;
    if (session.agentAccountId && account?.ownerUserId !== actorId) return null;
    const [rows, installed] = await Promise.all([this.deps.limits.listForAccounts({ accountIds: account ? [account.id] : [], hostId: this.deps.hostId }), this.codexInstalled()]);
    if (!account) return defaultLoginOf(rows, installed)[session.agent];
    return account.removedAt ? needsLoginState() : accountState(account, rows);
  }

  private async operatorChoices(actorId: string, taskId: string) {
    await this.requireOperator(actorId, taskId);
    return this.deps.choices.choicesOf(taskId);
  }

  private async requireOperator(actorId: string, taskId: string) {
    const projectId = await this.deps.choices.projectIdOf(taskId);
    if (!projectId) throw new WorkAccountError("not_found", "Trabalho não encontrado.");
    await this.deps.authorization.requireOperate({ projectId, taskId, actorId }, { action: "usage_limits.read" });
  }

  private async codexInstalled() {
    const status = await this.deps.hosts.codexStatus(this.deps.hostId);
    return status?.reason !== CODEX_MISSING;
  }
}

function rowOf(rows: UsageLimitsRow[], accountId: string | null, provider?: UsageProvider) {
  return rows.find((row) => row.accountId === accountId && (accountId !== null || row.provider === provider));
}

function accountState(account: AgentAccountRecord, rows: UsageLimitsRow[]) {
  return account.status === LOGGED_IN_STATUS ? stateOfRow(rowOf(rows, account.id)) : needsLoginState();
}

function defaultLoginOf(rows: UsageLimitsRow[], codexInstalled: boolean): UsageLimitsDefaults {
  const codex = codexInstalled ? stateOfRow(rowOf(rows, null, "codex")) : notInstalledState();
  return { claude: stateOfRow(rowOf(rows, null, "claude")), codex };
}

function choiceState(input: { choice: TaskAgentAccountChoice | undefined; actorId: string; rows: UsageLimitsRow[] }) {
  const { choice } = input;
  if (!choice) return null;
  if (choice.ownerUserId !== input.actorId || choice.removedAt || choice.status !== LOGGED_IN_STATUS) return needsLoginState();
  return stateOfRow(rowOf(input.rows, choice.accountId));
}
