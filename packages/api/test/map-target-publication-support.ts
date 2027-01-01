import { projectMaps, mapEntities } from "../src/infra/database/schema";
import { publicationCase } from "./task-publication-case";
import type { GitHubIssueGateway } from "../src/application/github/issueGateway";
import { draft } from "./task-api-support";
import type { IssueDraft } from "../src/application/services/tasks/taskContracts";

export async function mapTargetPublicationCase(input: { targets?: (ids: { activeId: string; removedId: string }) => IssueDraft["mapTargets"]; requiresMapTarget?: boolean; activeItems?: boolean; creation?: Awaited<ReturnType<GitHubIssueGateway["create"]>> } = {}) {
  return publicationCase({ draft: { ...draft }, requiresMapTarget: input.requiresMapTarget ?? true, creation: input.creation, mapTargetSetup: async (database, projectId) => {
    if (input.activeItems === false) return [];
    const [map] = await database.insert(projectMaps).values({ projectId }).returning();
    const [active, removed] = await database.insert(mapEntities).values([{ mapId: map!.id, type: "queue", name: "Fila", state: "planned" }, { mapId: map!.id, type: "backend", name: "API removida", removedAt: new Date() }]).returning();
    return input.targets?.({ activeId: active!.id, removedId: removed!.id }) ?? [];
  } });
}
