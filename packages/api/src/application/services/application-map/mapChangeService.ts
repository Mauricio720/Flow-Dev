import type { SessionPrincipal } from "../../../context";
import type { MapDao } from "../../database/dao/mapDao";
import type { MapChatClaim } from "../../database/dao/mapChatWorkerDao";
import type { AgentChoice } from "../../agents/agentTypes";
import type { MapWriteSummary } from "../../application-map/mapResult";
import type { MapAgentOutput } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";
import { MapError } from "../../application-map/mapErrors";
import { RepositoryArchivedError, RepositoryRateLimitedError, RepositoryUnavailableError } from "../../github/repositoryErrors";

type RepositoryAccess = { requireWrite(actor: SessionPrincipal, projectId: string): Promise<unknown> };

export class MapChangeService {
  constructor(private readonly dao: MapDao, private readonly repositories: RepositoryAccess, private readonly now: () => Date = () => new Date()) {}

  async apply(input: { claim: MapChatClaim; references: ReadReference[]; output: MapAgentOutput; choice: AgentChoice; onResult?: (result: MapWriteSummary) => void }): Promise<"done" | "stale"> {
    if (input.output.kind !== "changes") return await this.dao.respond({ claim: input.claim, choice: input.choice, message: input.output.message, now: this.now() }) ? "done" : "stale";
    try { await this.repositories.requireWrite({ userId: input.claim.userId }, input.claim.projectId); }
    catch (error) {
      if (error instanceof RepositoryUnavailableError || error instanceof RepositoryRateLimitedError) throw new Error("provider_failed");
      throw new Error(error instanceof RepositoryArchivedError ? "repository_archived" : "access_lost");
    }
    const saved = await this.dao.apply({ claim: input.claim, choice: input.choice, references: input.references, operations: input.output.operations, message: input.output.message, now: this.now() });
    if (saved) input.onResult?.(saved);
    return saved ? "done" : "stale";
  }

  async confirmRemoval(actor: SessionPrincipal, input: { projectId: string; requestId: string; listHash: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.dao.confirmRemoval({ ...input, actorId: actor.userId, now: this.now() });
  }

  async movePositions(actor: SessionPrincipal, input: { projectId: string; positions: { entityId: string; x: number; y: number }[] }) {
    await this.repositories.requireWrite(actor, input.projectId);
    const layout = await this.dao.movePositions(input);
    if (layout < 0) throw new MapError("invalid_position", "Uma ou mais figuras não pertencem a este mapa.");
    return { layout };
  }
}

