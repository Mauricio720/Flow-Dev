import type { RouterOutputs } from "@flow-dev/api";

export type MapTarget = NonNullable<RouterOutputs["tasks"]["byId"]["currentRevision"]>["draft"]["mapTargets"][number];
export type ProposedTarget = Extract<MapTarget, { kind: "new_entity" }>;
export type LinkedTarget = Exclude<MapTarget, { kind: "new_entity" }>;
export type TargetKind = LinkedTarget["kind"];
export type MapOperation = LinkedTarget["operation"];
export type TargetPatch = { operation?: MapOperation; intent?: string };

export const MAX_TARGETS = 20;
export const MAX_INTENT = 500;

export function isProposal(target: MapTarget): target is ProposedTarget {
  return target.kind === "new_entity";
}

export function linkedTargets(targets: MapTarget[]) {
  return targets.filter((target): target is LinkedTarget => !isProposal(target));
}

export function targetKey(target: MapTarget) {
  return isProposal(target) ? `new_entity:${target.proposalId}` : `${target.kind}:${target.itemId}`;
}

export function initialOperation(state: string | null): MapOperation {
  return state === "planned" ? "create" : "change";
}
