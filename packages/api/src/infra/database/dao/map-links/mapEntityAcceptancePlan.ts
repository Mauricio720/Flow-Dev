import { planMapChanges } from "../../../../application/application-map/planMapChanges";
import type { ReadReference } from "../../../../application/application-map/mapReferences";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import type { ProposedEntity } from "../../../../application/services/map-links/mapTargetContracts";
import type { MapEntityAcceptanceInput } from "../../../../application/database/dao/mapEntityAcceptanceDao";
import type { TaskRecord } from "../../../../application/database/dao/taskDao";
import type { IssueDraft } from "../../../../application/services/tasks/taskContracts";

type AcceptancePlanInput = { task: TaskRecord; map: { id: string; revisionNumber: number }; snapshot: MapSnapshot; draft: IssueDraft; evidenceBindings: unknown[]; proposal: ProposedEntity; input: MapEntityAcceptanceInput; now: Date };

export function planEntityAcceptance(context: AcceptancePlanInput) {
  const references = proposalParent(context);
  return planMapChanges({ snapshot: context.snapshot, references, now: context.now, operations: [{ op: "create_entity", ref: "accepted-proposal", parent: context.proposal.parentId ? "proposal-parent" : null, fields: { name: context.proposal.name, type: context.proposal.type, technology: context.proposal.technology, responsibility: context.proposal.responsibility, codeRefs: [], state: "planned" } }] });
}

function proposalParent(context: AcceptancePlanInput): ReadReference[] {
  if (!context.proposal.parentId) return [];
  const parent = context.snapshot.entities.find((entity) => entity.id === context.proposal.parentId && entity.removedAt === null);
  return parent ? [{ alias: "proposal-parent", kind: "entity", id: parent.id, version: parent.version }] : [];
}
