import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { TransferInput } from "../application/services/machines/transferTypes";
import type { WorkTransferPreviewService } from "../application/services/machines/workTransferPreview";
import type { WorkTransferService } from "../application/services/machines/workTransferService";
import type { SessionPrincipal } from "../context";

export type WorkMachineControllerDeps = { authorization: Pick<WorkAuthorization, "requireOperate" | "requireRead">; previews: Pick<WorkTransferPreviewService, "preview">; transfers: Pick<WorkTransferService, "transfer"> };

export class WorkMachineController {
  constructor(private readonly deps: WorkMachineControllerDeps) {}

  async preview(actor: SessionPrincipal, input: { projectId: string; taskId: string }) {
    return this.deps.previews.preview(await this.operatorScope(actor, input));
  }

  async transfer(actor: SessionPrincipal, input: TransferInput) {
    const scope = await this.operatorScope(actor, input);
    return this.deps.transfers.transfer({ ...scope, version: input.version, force: input.force, withoutRemote: input.withoutRemote });
  }

  private async operatorScope(actor: SessionPrincipal, { projectId, taskId }: { projectId: string; taskId: string }) {
    const scope = { projectId, taskId, actorId: actor.userId };
    await this.deps.authorization.requireOperate(scope);
    const { issueNumber } = await this.deps.authorization.requireRead(scope);
    return { ...scope, issueNumber };
  }
}
