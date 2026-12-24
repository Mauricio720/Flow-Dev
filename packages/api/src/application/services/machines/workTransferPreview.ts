import type { WorktreeChoiceState } from "../../database/dao/worktreeChoiceDao";
import type { WorkMachineRecord } from "../../database/dao/workMachineDao";
import type { WorkTransferDao } from "../../database/dao/workTransferDao";
import type { SessionHostDao } from "../../terminal/sessionInteractionPorts";
import type { RemoteBranchReader } from "../../worktrees/remoteBranch";
import { CHECKOUT_MODE } from "../../worktrees/worktreeChoice";
import { effectiveChoice, worktreeBranchOf } from "../worktrees/worktreeRules";
import { REMOTE_FAILURE_TEXT } from "./machineErrorCatalog";
import { machineName } from "./machineName";
import type { TransferContextReader, TransferScope } from "./transferContext";
import type { TransferBranch, TransferNotice, TransferPreview } from "./transferTypes";

export type WorkTransferPreviewDeps = { context: TransferContextReader; dao: WorkTransferDao; hosts: Pick<SessionHostDao, "presence">; remote: Pick<RemoteBranchReader, "lookup">; branchExists: (root: string, branch: string) => Promise<boolean>; hostId: string };

export class WorkTransferPreviewService {
  constructor(private readonly deps: WorkTransferPreviewDeps) {}

  async preview(scope: TransferScope): Promise<TransferPreview> {
    const state = await this.deps.context.openWork(scope.taskId);
    const owner = await this.deps.context.owner(scope.taskId);
    if (!owner || owner.hostId === this.deps.hostId) throw this.deps.context.changedError(owner);
    const { repository, checkout } = await this.deps.context.readCheckout(scope);
    const [blockers, ownerView, notices] = await Promise.all([this.deps.dao.blockers(scope.taskId), this.ownerView(owner), this.notices(scope.taskId, state)]);
    const branch = await this.branch({ name: worktreeBranchOf(scope.issueNumber), repository, root: checkout?.path ?? null });
    const destination = { name: machineName(this.deps.hostId, owner.hostId), checkoutReady: checkout !== null };
    return { owner: ownerView, destination, blockers, forceable: blockers.length > 0 && !ownerView.online, branch, notices, version: owner.version };
  }

  private async ownerView(owner: WorkMachineRecord) {
    const { online, lastSeenAt } = await this.deps.hosts.presence(owner.hostId);
    return { name: machineName(owner.hostId, this.deps.hostId), online, lastSeenAt: lastSeenAt?.toISOString() ?? null };
  }

  private async notices(taskId: string, state: WorktreeChoiceState) {
    const facts = await this.deps.dao.noticeFacts({ taskId, destinationHostId: this.deps.hostId });
    const notices: TransferNotice[] = [];
    if (facts.interruptedSessions) notices.push("interrupted_sessions");
    if (effectiveChoice(state).mode === CHECKOUT_MODE) notices.push("switches_to_worktree");
    if (facts.accountsElsewhere) notices.push("accounts_reset");
    return notices;
  }

  private async branch({ name, repository, root }: { name: string; repository: string; root: string | null }): Promise<TransferBranch> {
    if (!root) return { name, remote: "unavailable", reason: null, localExists: false };
    const [found, localExists] = await Promise.all([this.deps.remote.lookup({ checkoutRoot: root, repository, branch: name }), this.deps.branchExists(root, name)]);
    const reason = found.kind === "unavailable" ? REMOTE_FAILURE_TEXT[found.reason] : null;
    return { name, remote: found.kind, reason, localExists };
  }
}
