import { MAX_MAP_TARGETS, normalizeIntent } from "./mapTargetRules";
import { connectionLabels } from "./connectionLabel";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapOrigin } from "./conversationOrigin";
import { originTarget } from "./originTarget";
import type { LinkedTarget, MapTarget, ProposedEntity } from "./mapTargetContracts";

type SuggestedMapTarget = { kind: "entity" | "connection"; itemId: string; operation: LinkedTarget["operation"]; intent: string };
type SuggestedProposal = Omit<ProposedEntity, "parentId"> & { parentId: string | null };

export function resolveSuggestedTargets(input: { snapshot: MapSnapshot | null; references: ReadReference[]; suggestions: MapTarget[]; origin: MapOrigin | null; title: string; firstDraft: boolean; currentTargets?: MapTarget[] }) {
  const suggestions = input.suggestions.map((target) => ({ ...target, intent: normalizeIntent(target.intent, input.title) }));
  const resolved = input.snapshot ? resolveKnownSuggestions(input.snapshot, input.references, suggestions) : { targets: [], dropped: suggestions.length };
  const available = [...(input.currentTargets ?? [])];
  const targets = resolved.targets.map((target) => preserveCurrent(target, available));
  if (input.snapshot && input.firstDraft && input.origin) addOrigin(targets, originTarget({ snapshot: input.snapshot, origin: input.origin, title: input.title }));
  const unique = uniqueTargets(targets);
  const origin = input.firstDraft && input.origin && unique.find((target) => target.kind !== "new_entity" && target.kind === input.origin?.kind && target.itemId === input.origin.itemId);
  const limited = unique.length > MAX_MAP_TARGETS && origin ? [...unique.filter((target) => target !== origin).slice(0, MAX_MAP_TARGETS - 1), origin] : unique.slice(0, MAX_MAP_TARGETS);
  return { targets: limited, suggested: resolved.targets.length, dropped: resolved.dropped + Math.max(0, targets.length - MAX_MAP_TARGETS), proposed: targets.filter((target) => target.kind === "new_entity").length };
}

function resolveKnownSuggestions(snapshot: MapSnapshot, references: ReadReference[], suggestions: MapTarget[]) {
  const byAlias = new Map(references.map((reference) => [reference.alias, reference]));
  const targets: MapTarget[] = [];
  const label = connectionLabels(snapshot);
  const entities = new Map(snapshot.entities.map((entity) => [entity.id, entity]));
  const connections = new Map(snapshot.connections.map((connection) => [connection.id, connection]));
  let dropped = 0;
  for (const suggestion of suggestions) {
    const resolved = suggestion.kind === "new_entity" ? resolveProposal(suggestion, { entities, byAlias }) : resolveLinked(suggestion, { snapshot, byAlias, label, entities, connections });
    if (resolved) targets.push(resolved); else dropped += 1;
  }
  return { targets: uniqueTargets(targets), dropped };
}

function resolveLinked(suggestion: LinkedTarget, input: { snapshot: MapSnapshot; byAlias: Map<string, ReadReference>; label: ReturnType<typeof connectionLabels>; entities: Map<string, MapSnapshot["entities"][number]>; connections: Map<string, MapSnapshot["connections"][number]> }) {
  const { snapshot, byAlias, label, entities, connections } = input;
  const reference = byAlias.get(suggestion.itemId);
  const item = reference && reference.kind === suggestion.kind ? (suggestion.kind === "entity" ? entities.get(reference.id) : connections.get(reference.id)) : null;
  if (!item || item.removedAt) return null;
  return { ...suggestion, itemId: item.id, name: "name" in item ? item.name : label(item), type: item.type, baseRevision: snapshot.revision };
}

function resolveProposal(proposal: SuggestedProposal, input: { entities: Map<string, MapSnapshot["entities"][number]>; byAlias: Map<string, ReadReference> }): ProposedEntity | null {
  if (!proposal.parentId) return { ...proposal, parentId: null };
  const parent = input.byAlias.get(proposal.parentId);
  if (!parent || parent.kind !== "entity" || (!input.entities.has(parent.id) || Boolean(input.entities.get(parent.id)?.removedAt))) return null;
  return { ...proposal, parentId: parent.id };
}

function addOrigin(targets: MapTarget[], origin: LinkedTarget | null) {
  if (!origin) return;
  const index = targets.findIndex((target) => target.kind === origin.kind && target.itemId === origin.itemId);
  if (index < 0) targets.push(origin);
  else targets[index] = { ...targets[index] as LinkedTarget, baseRevision: origin.baseRevision };
}

function uniqueTargets(targets: MapTarget[]) {
  const seenItems = new Set<string>();
  const seenProposals = new Set<string>();
  return targets.filter((target) => {
    const key = target.kind === "new_entity" ? target.proposalId : `${target.kind}:${target.itemId}`;
    const seen = target.kind === "new_entity" ? seenProposals : seenItems;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}


function preserveCurrent(target: MapTarget, current: MapTarget[]): MapTarget {
  if (target.kind === "new_entity") {
    const match = current.find((item) => item.kind === "new_entity" && item.name === target.name && item.type === target.type && item.parentId === target.parentId && item.intent === target.intent && item.technology === target.technology && item.responsibility === target.responsibility);
    if (match) current.splice(current.indexOf(match), 1);
    return match ?? target;
  }
  const match = current.find((item) => item.kind !== "new_entity" && item.kind === target.kind && item.itemId === target.itemId);
  return match && match.kind !== "new_entity" ? { ...target, name: match.name, type: match.type, baseRevision: match.baseRevision } : target;
}
