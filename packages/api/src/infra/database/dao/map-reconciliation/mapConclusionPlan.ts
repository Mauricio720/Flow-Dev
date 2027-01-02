import { planMapChanges, type PlannedChange } from "../../../../application/application-map/planMapChanges";
import { snapshotReferences } from "../../../../application/application-map/snapshotReferences";
import type { MapProposalRecord } from "../../../../application/database/dao/mapReconciliationDao";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import { makeRemovalList } from "../application-map/mapRemovalWriter";

export type ConclusionPlan = { changes: PlannedChange[]; removalItems: ReturnType<typeof makeRemovalList>["items"]; outdatedLinkIds: string[] };

export function planConclusion(input: { proposals: MapProposalRecord[]; snapshot: MapSnapshot; at: Date }): ConclusionPlan {
  const accepted = input.proposals.filter((proposal) => proposal.decision === "accepted");
  const plan = planOperations(input.snapshot, accepted.flatMap((proposal) => proposal.operations));
  const outdatedLinkIds = outdatedProposals({ accepted, snapshot: input.snapshot, refused: plan.refused.length > 0 });
  const removal = makeRemovalList(input.snapshot, plan.removalTargets);
  const removals = new Map(removal.items.map((item) => [`${item.kind}:${item.id}`, item]));
  const changes = plan.changes.map((change) => change.action === "removed" ? removedChange(change, input.at) : change).filter((change) => change.action !== "removed" || !removals.has(`${change.kind}:${change.id}`));
  for (const item of removals.values()) changes.push(removedItemChange(input.snapshot, item, input.at));
  return { changes, removalItems: [...removals.values()], outdatedLinkIds };
}

function planOperations(snapshot: MapSnapshot, operations: MapProposalRecord["operations"]) {
  return planMapChanges({ snapshot, references: snapshotReferences(snapshot), operations });
}

function outdatedProposals(input: { accepted: MapProposalRecord[]; snapshot: MapSnapshot; refused: boolean }) {
  const stale = input.accepted.filter((proposal) => !versionsMatch(proposal, input.snapshot) || !removalMatches(proposal, input.snapshot));
  const refused = input.refused ? input.accepted.filter((proposal) => planOperations(input.snapshot, proposal.operations).refused.length) : [];
  const affected = stale.length || refused.length ? [...stale, ...refused] : input.refused ? input.accepted : [];
  return [...new Set(affected.map((proposal) => proposal.linkId))];
}

function removedChange(change: PlannedChange, at: Date): PlannedChange {
  const before = change.before;
  return { ...change, after: before ? { ...before, removedAt: at.toISOString(), version: before.version + 1 } : null };
}

function removedItemChange(snapshot: MapSnapshot, item: ReturnType<typeof makeRemovalList>["items"][number], at: Date): PlannedChange {
  const before = findItem(snapshot, item.kind, item.id);
  return { kind: item.kind, action: "removed", id: item.id, before, after: before ? { ...before, removedAt: at.toISOString(), version: before.version + 1 } : null };
}

function removalMatches(proposal: MapProposalRecord, snapshot: MapSnapshot) {
  const list = makeRemovalList(snapshot, planOperations(snapshot, proposal.operations).removalTargets);
  return (!list.items.length && proposal.removal === null) || list.listHash === removalHash(proposal.removal);
}

function versionsMatch(proposal: MapProposalRecord, snapshot: MapSnapshot) {
  return Object.entries(proposal.itemVersions).every(([id, version]) => {
    const item = snapshot.entities.find((entity) => entity.id === id) ?? snapshot.connections.find((connection) => connection.id === id);
    return item?.version === version;
  });
}

function removalHash(removal: unknown) {
  if (!removal || typeof removal !== "object" || !("listHash" in removal)) return null;
  return (removal as { listHash?: unknown }).listHash;
}

function findItem(snapshot: MapSnapshot, kind: "entity" | "connection", id: string) {
  return kind === "entity" ? snapshot.entities.find((entity) => entity.id === id) ?? null : snapshot.connections.find((connection) => connection.id === id) ?? null;
}
