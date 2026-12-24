import type { TransferOutcome, WorkTransferDao } from "../../database/dao/workTransferDao";
import type { WorkMachineRecord } from "../../database/dao/workMachineDao";
import type { SessionHostDao } from "../../terminal/sessionInteractionPorts";
import { TaskError } from "../tasks/taskErrors";
import { worktreeTargetOf } from "../worktrees/worktreeRules";
import { machineName } from "./machineName";
import { machineView, type MachineView } from "./machineView";
import { transferActiveError } from "./transferActiveError";
import type { TransferBranchPreparation } from "./transferBranchSource";
import type { TransferContextReader, TransferScope } from "./transferContext";
import type { WorkTransferLog } from "./workMachineLog";

export type TransferRequest = TransferScope & { version: number; force: boolean; withoutRemote: boolean };
export type WorkTransferServiceDeps = { context: TransferContextReader; dao: WorkTransferDao; hosts: Pick<SessionHostDao, "presence">; branch: Pick<TransferBranchPreparation, "prepare">; hostId: string; log: WorkTransferLog };
type Transferred = Extract<TransferOutcome, { kind: "transferred" }>;

export class WorkTransferService {
  constructor(private readonly deps: WorkTransferServiceDeps) {}

  async transfer(request: TransferRequest): Promise<MachineView> {
    try {
      return await this.attempt(request);
    } catch (error) {
      if (error instanceof TaskError) this.deps.log.transferRefused({ taskId: request.taskId, hostId: this.deps.hostId, actorId: request.actorId, reason: error.reason });
      throw error;
    }
  }

  private async attempt(request: TransferRequest) {
    await this.deps.context.openWork(request.taskId);
    const owner = await this.deps.context.owner(request.taskId);
    if (owner?.hostId === this.deps.hostId) return this.view(request.taskId, owner.version);
    if (!owner || owner.version !== request.version) throw this.deps.context.changedError(owner);
    await this.requireIdle(owner, request.force);
    const { repository, checkout } = await this.deps.context.requireCheckout(request);
    await this.deps.branch.prepare({ target: worktreeTargetOf(checkout.path, request.issueNumber), repository, withoutRemote: request.withoutRemote });
    return this.commit(request);
  }

  private async requireIdle(owner: WorkMachineRecord, force: boolean) {
    const blockers = await this.deps.dao.blockers(owner.taskId);
    if (blockers.length === 0) return;
    const { online } = await this.deps.hosts.presence(owner.hostId);
    if (online || !force) throw transferActiveError({ machine: machineName(owner.hostId, this.deps.hostId), blockers, forceable: !online });
  }

  private async commit(request: TransferRequest) {
    const outcome = await this.deps.dao.transfer({ taskId: request.taskId, destinationHostId: this.deps.hostId, actorId: request.actorId, version: request.version, force: request.force });
    if (outcome.kind === "changed") throw this.deps.context.changedError(outcome.hostId ? { taskId: request.taskId, hostId: outcome.hostId, version: 0 } : null);
    if (outcome.kind === "active") throw transferActiveError({ machine: machineName(outcome.hostId, this.deps.hostId), blockers: outcome.blockers, forceable: outcome.forceable });
    if (outcome.kind === "transferred") this.logTransferred(request, outcome);
    return this.view(request.taskId, outcome.version);
  }

  private logTransferred(request: TransferRequest, outcome: Transferred) {
    const { fromHostId, forced, endedSessions } = outcome;
    this.deps.log.transferred({ taskId: request.taskId, fromHostId, hostId: this.deps.hostId, actorId: request.actorId, forced, withoutRemote: request.withoutRemote, endedSessions });
  }

  private view(taskId: string, version: number) {
    return machineView({ taskId, hostId: this.deps.hostId, version }, this.deps.hostId, true, false);
  }
}
