import { connectionLabels } from "./connectionLabel";
import type { MapSnapshot } from "../../application-map/mapTypes";
import type { LinkedTarget } from "./mapTargetContracts";
import type { IssueDraft } from "../tasks/taskContracts";
import { TaskError } from "../tasks/taskErrors";
import { findMapItem } from "./mapItemRules";

export function normalizeSavedTargets(input: { snapshot: MapSnapshot | null; current: IssueDraft | null; next: IssueDraft }): IssueDraft {
  const currentByItem = new Map((input.current?.mapTargets ?? []).filter((target) => target.kind !== "new_entity").map((target) => [`${target.kind}:${target.itemId}`, target]));
  const label = input.snapshot ? connectionLabels(input.snapshot) : null;
  const mapTargets = input.next.mapTargets.map((target) => {
    if (target.kind === "new_entity") return keepCurrentProposal(target, input.current);
    const existing = currentByItem.get(`${target.kind}:${target.itemId}`);
    if (existing) return { ...existing, operation: target.operation, intent: target.intent };
    return completeNewTarget(target, input.snapshot, label);
  });
  return { ...input.next, mapTargets };
}

function keepCurrentProposal(target: Extract<IssueDraft["mapTargets"][number], { kind: "new_entity" }>, current: IssueDraft | null) {
  const proposal = current?.mapTargets.find((item) => item.kind === "new_entity" && item.proposalId === target.proposalId);
  if (!proposal || JSON.stringify(proposal) !== JSON.stringify(target)) throw new TaskError("map_target_invalid", { mapTargets: "map_target_invalid" });
  return proposal;
}

function completeNewTarget(target: LinkedTarget, snapshot: MapSnapshot | null, label: ReturnType<typeof connectionLabels> | null) {
  if (!snapshot) throw new TaskError("map_target_invalid", { mapTargets: "map_target_invalid" });
  const item = findMapItem(snapshot, target.kind, target.itemId);
  if (!item) throw new TaskError("map_target_invalid", { mapTargets: "map_target_invalid" });
  return { ...target, baseRevision: snapshot.revision, name: "name" in item ? item.name : label!(item), type: item.type };
}
