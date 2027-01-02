import type { SessionReference } from "../../application/database/dao/mapReconciliationDao";
import type { MapSnapshot } from "../../application/application-map/mapTypes";
import { unbindOperations } from "../../application/services/map-reconciliation/boundOperations";
import { priorProposals, type ProposalHistory } from "../../application/services/map-reconciliation/priorProposals";

type Link = { id: string; entityId: string | null; connectionId: string | null; operation: string; intent: string };
type TargetsInput = { references: SessionReference[]; links: Link[]; snapshot: MapSnapshot; linkIds: string[] | null };

export function mapTargetPrompts(input: TargetsInput) {
  return input.references.flatMap((reference) => {
    const link = input.links.find((item) => item.id === reference.linkId);
    if (!link || (input.linkIds !== null && !input.linkIds.includes(link.id))) return [];
    return [targetPrompt(link, input.snapshot, reference.alias)];
  });
}

export function mapPreviousDecisions(input: { history: ProposalHistory; references: SessionReference[]; snapshot: MapSnapshot }) {
  const aliases = new Map(input.references.map((reference) => [reference.id, reference.alias]));
  const itemIds = new Set([...input.snapshot.entities, ...input.snapshot.connections].map((item) => item.id));
  return priorProposals(input.history).flatMap((proposal) => {
    const alias = input.references.find((reference) => reference.linkId === proposal.linkId)?.alias;
    if (!alias) return [];
    const operations = unbindOperations(proposal.operations, { aliases, itemIds });
    return [{ alias, decision: proposal.decision, reason: proposal.decisionReason, operations, explanation: proposal.explanation }];
  });
}

function targetPrompt(link: Link, snapshot: MapSnapshot, alias: string) {
  const entity = snapshot.entities.find((item) => item.id === link.entityId);
  const connection = snapshot.connections.find((item) => item.id === link.connectionId);
  const source = snapshot.entities.find((item) => item.id === connection?.sourceId)?.name ?? "?";
  const target = snapshot.entities.find((item) => item.id === connection?.targetId)?.name ?? "?";
  return { alias, name: entity?.name ?? `${source} → ${target}`, kind: link.entityId ? "entity" as const : "connection" as const, operation: link.operation, intent: link.intent, state: entity?.state ?? null, technology: entity?.technology ?? connection?.protocol ?? null, responsibility: entity?.responsibility ?? connection?.evidence ?? null, codeRefs: entity?.codeRefs ?? [] };
}
