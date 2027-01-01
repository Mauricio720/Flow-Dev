import { and, eq } from "drizzle-orm";
import type { MapEntityAcceptanceDao, MapEntityAcceptanceInput, MapEntityAcceptanceResult } from "../../../../application/database/dao/mapEntityAcceptanceDao";
import { parseIssueDraft } from "../../../../application/services/tasks/draftRules";
import { TaskError } from "../../../../application/services/tasks/taskErrors";
import { findTask, payloadHash } from "../tasks/taskCommandHelpers";
import { insertDraftRevision } from "../tasks/draftRevisionWriter";
import { insertRevisions } from "../application-map/mapRevisionWriter";
import { writeChanges } from "../application-map/mapChangeWriter";
import { placeEntities } from "../application-map/mapPlacement";
import { readMapSnapshot } from "../application-map/mapSnapshot";
import { assertTaskAdmissionAllowed } from "../issue-deletion/deletionFence";
import { insertReceipt, readReceipt } from "./mapEntityAcceptanceReceipt";
import { planEntityAcceptance } from "./mapEntityAcceptancePlan";
import { projectMaps, taskDraftRevisions, tasks } from "../../schema";
import type { Database } from "../../client";
import { toTaskRevision } from "../tasks/taskDaoMapping";

export class DrizzleMapEntityAcceptanceDao implements MapEntityAcceptanceDao {
  constructor(private readonly database: Database, private readonly now: () => Date = () => new Date()) {}

  accept(input: MapEntityAcceptanceInput) {
    return this.database.transaction(async (transaction) => {
      const database = transaction as unknown as Database;
      const task = await findTask(database, input.projectId, input.taskId);
      const hash = payloadHash([input.taskId, input.expectedVersion, input.baseRevisionId, input.proposalId]);
      const replay = await readReceipt(database, input, hash);
      if (replay) return replay;
      await validateTask(database, task, input);
      const map = await lockMap(database, input.projectId);
      const snapshot = await readMapSnapshot(database, input.projectId);
      if (!snapshot) throw new TaskError("map_entity_refused", { reason: "O mapa do projeto não está disponível." });
      const stored = await readCurrentDraft(database, task.id, input.baseRevisionId);
      const proposal = stored.draft.mapTargets.find((target) => target.kind === "new_entity" && target.proposalId === input.proposalId);
      if (!proposal || proposal.kind !== "new_entity") throw new TaskError("map_target_invalid");
      const result = await applyProposal(database, { task, map, snapshot, draft: stored.draft, evidenceBindings: stored.evidenceBindings, proposal, input, now: this.now() });
      await insertReceipt(database, input, hash, result);
      return result;
    });
  }
}

async function validateTask(database: Database, task: Awaited<ReturnType<typeof findTask>>, input: MapEntityAcceptanceInput) {
  if (task.authorUserId !== input.actorUserId) throw new TaskError("author_required");
  if (task.version !== input.expectedVersion || task.currentRevisionId !== input.baseRevisionId) throw new TaskError("revision_conflict");
  if (task.activeOperationId) throw new TaskError("operation_active");
  if (task.pendingProposalOperationId) throw new TaskError("refinement_pending");
  if (["published", "publication_uncertain"].includes(task.status)) throw new TaskError("task_complete");
  await assertTaskAdmissionAllowed(database, task.id);
}

async function lockMap(database: Database, projectId: string) {
  const map = (await database.select().from(projectMaps).where(eq(projectMaps.projectId, projectId)).for("update").limit(1))[0];
  if (!map) throw new TaskError("map_entity_refused", { reason: "O mapa do projeto não está disponível." });
  return map;
}

async function readCurrentDraft(database: Database, taskId: string, revisionId: string) {
  const row = (await database.select({ canonicalDraft: taskDraftRevisions.canonicalDraft, evidenceBindings: taskDraftRevisions.evidenceBindings }).from(taskDraftRevisions).where(and(eq(taskDraftRevisions.taskId, taskId), eq(taskDraftRevisions.id, revisionId))).limit(1))[0];
  if (!row) throw new TaskError("invalid_stored_content");
  return { draft: parseIssueDraft(row.canonicalDraft), evidenceBindings: row.evidenceBindings as unknown[] };
}

async function applyProposal(database: Database, context: Parameters<typeof planEntityAcceptance>[0]) {
  if (context.proposal.parentId && !context.snapshot.entities.some((entity) => entity.id === context.proposal.parentId && entity.removedAt === null)) throw new TaskError("map_entity_refused", { reason: "A entidade onde a parte nova entraria não está mais no mapa." });
  const plan = planEntityAcceptance(context);
  if (plan.refused.length) throw new TaskError("map_entity_refused", { reason: plan.refused[0]!.reason });
  if (plan.changes.length !== 1) throw new TaskError("map_entity_refused");
  await writeMapEntity(database, context, plan.changes);
  const entityId = plan.changes[0]!.id;
  const revision = await insertDraftRevision(database, { taskId: context.task.id, parentRevisionId: context.input.baseRevisionId, createdByUserId: context.input.actorUserId, draft: { ...context.draft, mapTargets: [...context.draft.mapTargets.filter((target) => target.kind !== "new_entity" || target.proposalId !== context.proposal.proposalId), { kind: "entity", itemId: entityId, operation: "create", intent: context.proposal.intent, baseRevision: context.map.revisionNumber + 1, name: context.proposal.name, type: context.proposal.type }] }, evidenceBindings: context.evidenceBindings });
  const updated = await database.update(tasks).set({ currentRevisionId: revision.id, version: context.input.expectedVersion + 1, updatedAt: context.now }).where(and(eq(tasks.id, context.task.id), eq(tasks.version, context.input.expectedVersion))).returning({ id: tasks.id });
  if (!updated.length) throw new TaskError("revision_conflict");
  return { revision: toTaskRevision(revision), version: context.input.expectedVersion + 1, entityId };
}

async function writeMapEntity(database: Database, context: Parameters<typeof planEntityAcceptance>[0], changes: Parameters<typeof insertRevisions>[1]["changes"]) {
  const tx = database as unknown as Parameters<typeof insertRevisions>[0];
  await writeChanges(tx, changes, { mapId: context.map.id, now: context.now });
  const savedSnapshot = await readMapSnapshot(database, context.input.projectId);
  if (!savedSnapshot) throw new TaskError("map_entity_refused");
  await placeEntities(tx, savedSnapshot, changes);
  await insertRevisions(tx, { mapId: context.map.id, userId: context.input.actorUserId, requestId: null, changes, snapshot: savedSnapshot, start: context.map.revisionNumber, now: context.now });
}
