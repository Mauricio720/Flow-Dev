import { vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import type { MapProposal, MapReconciliationView, MapTarget } from "@/features/issues/assigned-work/mapReconciliationClient";

export const MAP_SCOPE = { projectId: "p1", taskId: "t1" };

export function proposalOf(patch: Partial<MapProposal> = {}): MapProposal {
  return { version: 1, settled: false, outcome: "changed", explanation: "Passou a usar Rust", decision: null, decisionReason: null, decidedByName: null, decidedAt: null, changes: [], removal: null, ...patch };
}

export function targetOf(patch: Partial<MapTarget> = {}): MapTarget {
  return { linkId: "l1", name: "API", operation: "change", preparing: false, failure: null, proposal: proposalOf(), ...patch };
}

export function reconciliationOf(patch: Partial<MapReconciliationView["reconciliation"]> = {}) {
  return { id: "r1", version: 1, state: "open", revisionFrom: 3, revisionTo: null, ...patch } as NonNullable<MapReconciliationView["reconciliation"]>;
}

export function mapViewOf(patch: Partial<MapReconciliationView> = {}): MapReconciliationView {
  return { situation: { state: "pending", pendingTargets: 1 }, reconciliation: reconciliationOf(), run: null, proposals: [], targets: [targetOf()], notes: [], names: {}, canDecide: true, ...patch };
}

export function mapApi() {
  return vi.mocked(trpc.mapReconciliation, true);
}

export function givenMap(patch: Partial<MapReconciliationView> = {}) {
  mapApi().get.query.mockResolvedValue(mapViewOf(patch) as never);
}
