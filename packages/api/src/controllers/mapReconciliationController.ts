import type { MapReconciliationService } from "../application/services/map-reconciliation/mapReconciliationService";
import type { WorkAuthorization } from "../application/services/assigned-issues/workAuthorization";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { MapReconciliationRead } from "../application/database/dao/mapReconciliationDao";
import type { MapReconciliationView } from "../infra/database/dao/map-reconciliation/mapReconciliationView";
import type { SessionPrincipal } from "../context";

type Scope = { projectId: string; taskId: string };
type ViewReader = (input: Scope, record: MapReconciliationRead | null) => Promise<Partial<MapReconciliationView>>;
type Config = { hostId: string; agent: "claude" | "codex"; model: string; effort: string | null };
const NO_RECORD = { reconciliation: null, run: null, proposals: [] };

export class MapReconciliationController {
  constructor(private readonly service: MapReconciliationService, private readonly authorization: Pick<WorkAuthorization, "requireOperate" | "requireRead">, private readonly repositories: Pick<RepositoryAccessService, "requireRead" | "requireWrite">, private readonly config: Config, private readonly currentCode: (input: Scope) => Promise<string | null> = async () => null, private readonly view: ViewReader = async () => ({})) {}
  async get(actor: SessionPrincipal, input: Scope) {
    await this.authorization.requireRead({ ...input, actorId: actor.userId });
    const repository = await this.repositories.requireRead(actor, input.projectId);
    const codeTree = await this.currentCode(input);
    const record = await this.service.get({ ...input, codeTree });
    const view = await this.view(input, record);
    const canDecide = !repository.archived && await this.authorize(actor, input).then(() => true, () => false);
    return { ...(record ?? NO_RECORD), ...(view as MapReconciliationView), canDecide };
  }
  async decide(actor: SessionPrincipal, input: Scope & { linkId: string; version: number; decision: "accepted" | "rejected" | "unchanged"; reason?: string | null; listHash?: string | null }) {
    await this.authorize(actor, input);
    return this.service.decide({ ...input, codeTree: await this.actionCode(input), actorId: actor.userId });
  }
  async adjust(actor: SessionPrincipal, input: Scope & { linkId: string; version: number; request: string; requestKey: string }) {
    await this.authorize(actor, input);
    const codeTree = await this.actionCode(input);
    const prior = (await this.service.get({ ...input, codeTree }))?.run;
    const config = prior ? { hostId: this.config.hostId, agent: prior.agent as Config["agent"], model: prior.model, effort: prior.effort } : this.config;
    return this.service.adjust({ ...input, codeTree, actorId: actor.userId, ...config });
  }
  async retry(actor: SessionPrincipal, input: Scope & { requestKey: string }) {
    await this.authorize(actor, input);
    return this.service.retry({ ...input, codeTree: await this.actionCode(input), actorId: actor.userId, hostId: this.config.hostId });
  }
  async conclude(actor: SessionPrincipal, input: Scope & { version: number }) {
    await this.authorize(actor, input);
    return this.service.conclude({ ...input, codeTree: await this.actionCode(input), actorId: actor.userId, hostId: this.config.hostId });
  }
  private async actionCode(input: Scope) {
    return await this.currentCode(input) ?? "";
  }
  private async authorize(actor: SessionPrincipal, input: Scope) {
    await this.authorization.requireOperate({ ...input, actorId: actor.userId }, { action: "map.reconciliation" });
    await this.repositories.requireWrite(actor, input.projectId);
  }
}
