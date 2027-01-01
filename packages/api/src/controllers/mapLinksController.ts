import type { MapLinkService } from "../application/services/map-links/mapLinkService";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import type { SessionPrincipal } from "../context";
import { TaskError } from "../application/services/tasks/taskErrors";

type Scope = { projectId: string; taskId: string };
type Target = { kind: "entity" | "connection"; itemId: string; operation: "create" | "change" | "remove" | "investigate"; intent: string };

export class MapLinksController {
  constructor(private readonly links: MapLinkService, private readonly repositories: RepositoryAccessService) {}

  async byTask(actor: SessionPrincipal, input: Scope) {
    const repository = await this.repositories.requireRead(actor, input.projectId);
    return { ...await this.links.byTask(input), canEdit: !repository.archived };
  }

  async byItem(actor: SessionPrincipal, input: { projectId: string; kind: "entity" | "connection"; itemId: string; cursor?: string; limit: number }) {
    await this.repositories.requireRead(actor, input.projectId);
    return this.links.byItem(input);
  }

  async add(actor: SessionPrincipal, input: Scope & Target) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.links.add({ ...input, actorUserId: actor.userId, target: target(input) });
  }

  async update(actor: SessionPrincipal, input: Scope & { linkId: string; version: number; operation: Target["operation"]; intent: string }) {
    await this.repositories.requireWrite(actor, input.projectId);
    const current = (await this.links.byTask(input)).items.find((link) => link.id === input.linkId);
    if (!current) throw new TaskError("task_unavailable");
    return this.links.update({ ...input, actorUserId: actor.userId, expectedVersion: input.version, target: { kind: current.kind, itemId: current.itemId!, operation: input.operation, intent: input.intent } });
  }

  async remove(actor: SessionPrincipal, input: Scope & { linkId: string; version: number }) {
    await this.repositories.requireWrite(actor, input.projectId);
    return this.links.remove({ ...input, actorUserId: actor.userId, expectedVersion: input.version });
  }
}

function target(input: Target): Target { return { kind: input.kind, itemId: input.itemId, operation: input.operation, intent: input.intent }; }
