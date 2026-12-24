import type { AccountFailoverDao } from "../../agent-accounts/accountFailoverDao";
import type { TaskAgentAccountDao } from "../../agent-accounts/taskAgentAccountDao";
import { AssignedIssueError } from "../assigned-issues/assignedIssueErrors";
import type { WorkAuthorization } from "../assigned-issues/workAuthorization";
import { AccountFailoverError } from "./accountFailoverErrors";
import { TaskError } from "../tasks/taskErrors";
import type { MachineBoundAuthorization } from "../machines/machineBoundAuthorization";

export type FailoverState = { enabled: boolean; version: number; canEdit: boolean };
type Scope = { projectId: string; taskId: string; actorId: string };
type Authorization = Pick<WorkAuthorization, "requireRead" | "requireOperate"> & Partial<Pick<MachineBoundAuthorization, "requireOperateWithoutLog">>;

const NOT_FOUND_MESSAGE = "Trabalho não encontrado.";
const NOT_OPERATOR_MESSAGE = "Somente a pessoa operadora do trabalho pode alterar a troca de conta.";
const STALE_MESSAGE = "A troca de conta mudou; recarregue";
const DISABLED_STATE = { enabled: false, version: 0 };

export class AccountFailoverService {
  constructor(private readonly deps: { failover: AccountFailoverDao; tasks: Pick<TaskAgentAccountDao, "projectIdOf">; authorization: Authorization }) {}

  async get(input: { taskId: string; userId: string }): Promise<FailoverState> {
    const scope = await this.requireReadable(input);
    const canEdit = await this.canOperate(scope);
    return { ...(await this.current(input.taskId)), canEdit };
  }

  async set(input: { taskId: string; userId: string; enabled: boolean; version: number }): Promise<FailoverState> {
    const scope = await this.requireReadable(input);
    try {
      await this.deps.authorization.requireOperate(scope, { action: "account_failover.set" });
    } catch (error) {
      if (error instanceof AssignedIssueError) throw new AccountFailoverError("not_operator", NOT_OPERATOR_MESSAGE);
      throw error;
    }
    const saved = await this.deps.failover.save({ taskId: input.taskId, enabled: input.enabled, version: input.version, userId: input.userId });
    if (saved === "stale") throw new AccountFailoverError("stale", STALE_MESSAGE);
    return { ...saved, canEdit: true };
  }

  async isEnabled(taskId: string) {
    return (await this.current(taskId)).enabled;
  }

  private async current(taskId: string) {
    return (await this.deps.failover.find(taskId)) ?? DISABLED_STATE;
  }

  private async requireReadable(input: { taskId: string; userId: string }): Promise<Scope> {
    const projectId = await this.deps.tasks.projectIdOf(input.taskId);
    if (!projectId) throw new AccountFailoverError("not_found", NOT_FOUND_MESSAGE);
    const scope = { projectId, taskId: input.taskId, actorId: input.userId };
    await this.deps.authorization.requireRead(scope).catch(rethrowUnavailable);
    return scope;
  }

  private async canOperate(scope: Scope) {
    const canOperate = this.deps.authorization.requireOperateWithoutLog?.bind(this.deps.authorization) ?? this.deps.authorization.requireOperate.bind(this.deps.authorization);
    try { await canOperate(scope, { action: "account_failover.read_check" }); return true; }
    catch (error) { if (error instanceof AssignedIssueError || error instanceof TaskError && error.reason === "work_on_other_machine") return false; throw error; }
  }
}

function rethrowUnavailable(error: unknown): never {
  if (error instanceof AssignedIssueError) throw new AccountFailoverError("not_found", NOT_FOUND_MESSAGE);
  throw error;
}
