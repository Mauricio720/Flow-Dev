import { inArray } from "drizzle-orm";
import type { MapProposalRecord, MapReconciliationRead } from "../../../../application/database/dao/mapReconciliationDao";
import type { MapReconciliationSituation } from "../../../../application/services/map-reconciliation/reconciliationTypes";
import { proposalChanges } from "../../../../application/services/map-reconciliation/proposalChanges";
import type { MapSnapshot } from "../../../../application/application-map/mapTypes";
import type { Database } from "../../client";
import { users } from "../../schema";
import { proposalRemoval, readProposalMap } from "./mapProposalRemoval";
import { mapItemNames } from "./mapItemNames";

type ProposalMap = Awaited<ReturnType<typeof readProposalMap>>;
type Input = { taskId: string; projectId: string; record: MapReconciliationRead | null; situation: MapReconciliationSituation };

export async function readMapReconciliationView(database: Database, input: Input) {
  const map = await readProposalMap(database, input);
  const people = await decidersOf(database, input.record?.proposals ?? []);
  const names = map.snapshot ? mapItemNames(map.snapshot) : {};
  const run = input.record?.run ?? null;
  const active = run?.state === "queued" || run?.state === "generating";
  const targets = map.links.map((link) => {
    const proposal = input.record?.proposals.find((item) => item.linkId === link.id);
    const preparing = input.situation.state === "preparing" && (!proposal || (active && (!run.linkIds || run.linkIds.includes(link.id))));
    const failure = run?.state === "failed" && (!run.linkIds || run.linkIds.includes(link.id)) ? run.reason : null;
    const name = names[link.entityId ?? link.connectionId ?? ""] ?? "Item removido";
    return { linkId: link.id, name, operation: link.operation, preparing, failure, proposal: proposal ? proposalView(proposal, map, { names, people, concluded: input.record!.reconciliation.state === "concluded" }) : null };
  });
  return { situation: input.situation, names, targets, notes: input.record?.reconciliation.notes.split("\n").filter(Boolean) ?? [] };
}

function proposalView(proposal: MapProposalRecord, map: ProposalMap, context: { names: Record<string, string>; people: Map<string, string>; concluded: boolean }) {
  const { version, outcome, explanation, decision, decisionReason, decidedBy, decidedAt } = proposal;
  const settled = context.concluded || proposal.settledAt !== null;
  const snapshot: MapSnapshot | null = settled ? null : map.snapshot;
  const changes = snapshot ? proposalChanges({ operations: proposal.operations, references: map.references, snapshot }).map((change) => ({ kind: change.kind, action: change.action, id: change.id, name: context.names[change.id] ?? (change.after && "name" in change.after ? change.after.name : "Nova conexão"), before: change.before, after: change.after })) : [];
  const list = snapshot ? proposalRemoval(proposal.operations, snapshot, map.references) : null;
  const removal = list && (outcome === "removed" || list.items.length) ? list : null;
  return { version, settled, outcome, explanation, decision, decisionReason, decidedByName: decidedBy ? context.people.get(decidedBy) ?? null : null, decidedAt, changes, removal };
}

async function decidersOf(database: Database, proposals: MapProposalRecord[]) {
  const ids = proposals.flatMap((proposal) => proposal.decidedBy ? [proposal.decidedBy] : []);
  if (!ids.length) return new Map<string, string>();
  const rows = await database.select({ id: users.id, name: users.name, displayName: users.displayName }).from(users).where(inArray(users.id, ids));
  return new Map(rows.map((row) => [row.id, row.displayName ?? row.name ?? ""]));
}

export type MapReconciliationView = Awaited<ReturnType<typeof readMapReconciliationView>>;
