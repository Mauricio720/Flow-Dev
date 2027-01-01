import type { TaskDao } from "../application/database/dao/taskDao";
import type { SessionPrincipal } from "../context";
import type { RepositoryAccessService } from "../application/services/projects/repositoryAccessService";
import { validateMessageInput } from "../application/services/tasks/inputRules";
import { conversationOrigin } from "../application/services/map-links/conversationOrigin";
import { hasActiveItems } from "../application/services/map-links/mapItemRules";
import { TaskError } from "../application/services/tasks/taskErrors";

type StartInput = { projectId: string; requestKey: string; message: string; imageIds?: string[]; mapOrigin?: { kind: "entity" | "connection"; itemId: string } };

export async function startTask(dao: TaskDao, repositories: RepositoryAccessService, request: { actor: SessionPrincipal; input: StartInput }) {
  const { actor, input } = request;
  const { message, imageIds } = validateMessageInput(input);
  const repository = await repositories.requireRead(actor, input.projectId);
  await repositories.authoring.requireAdmin(actor);
  if (!actor.sessionId) throw new TaskError("session_required");
  const startInput = { ...input, actorUserId: actor.userId, sessionId: actor.sessionId, repositoryId: repository.githubId, repositoryNodeId: repository.nodeId, message, imageIds };
  const rawOrigin = input.mapOrigin ? { ...input.mapOrigin, operation: "change" as const, baseRevision: 0 } : null;
  const replay = await dao.replayStart({ ...startInput, mapOrigin: rawOrigin, requiresMapTarget: false });
  if (replay) return replay;
  const snapshot = await dao.mapSnapshot(input.projectId);
  const mapOrigin = snapshot ? conversationOrigin(snapshot, input.mapOrigin) : null;
  if (input.mapOrigin && !mapOrigin) throw new TaskError("map_target_invalid", { mapOrigin: "map_target_invalid" });
  return dao.start({ ...startInput, requiresMapTarget: snapshot ? hasActiveItems(snapshot) : false, mapOrigin });
}
