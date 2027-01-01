import type { GenerationInput } from "../../application/issue-author/issueAuthorGateway";
import type { MapTarget } from "../../application/services/map-links/mapTargetContracts";
import { mapTargetsSchema } from "../../application/services/map-links/mapTargetSchema";

type References = Map<string, GenerationInput["mapReferences"][number]>;

const ASSISTANT_ROLE = "assistant";

export function aliasedMapTargets(targets: MapTarget[], mapReferences: GenerationInput["mapReferences"]) {
  const references: References = new Map(mapReferences.map((reference) => [reference.id, reference]));
  return targets.flatMap((target) => aliasedTarget(target, references));
}

export function aliasedMessages(messages: GenerationInput["messages"], mapReferences: GenerationInput["mapReferences"]) {
  return messages.map((message) => message.role === ASSISTANT_ROLE ? { ...message, content: aliasedContent(message.content, mapReferences) } : message);
}

function aliasedTarget(target: MapTarget, references: References): Record<string, unknown>[] {
  if (target.kind === "new_entity") {
    const parentAlias = target.parentId ? references.get(target.parentId)?.alias ?? null : null;
    return [{ kind: target.kind, intent: target.intent, name: target.name, type: target.type, parentAlias, technology: target.technology, responsibility: target.responsibility }];
  }
  const reference = references.get(target.itemId);
  return reference?.kind === target.kind ? [{ kind: target.kind, alias: reference.alias, operation: target.operation, intent: target.intent }] : [];
}

function aliasedContent(content: string, mapReferences: GenerationInput["mapReferences"]) {
  const draft = storedDraft(content);
  if (!draft) return content;
  const targets = mapTargetsSchema.safeParse(draft.mapTargets);
  return JSON.stringify({ ...draft, mapTargets: targets.success ? aliasedMapTargets(targets.data, mapReferences) : [] });
}

function storedDraft(content: string): Record<string, unknown> | null {
  try {
    const value = JSON.parse(content) as Record<string, unknown> | null;
    return value && typeof value === "object" && "mapTargets" in value ? value : null;
  } catch {
    return null;
  }
}
