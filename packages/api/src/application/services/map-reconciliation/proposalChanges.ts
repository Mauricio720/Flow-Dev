import { planMapChanges, type PlannedChange } from "../../application-map/planMapChanges";
import type { Operation } from "../../application-map/mapOperations";
import type { ReadReference } from "../../application-map/mapReferences";
import type { MapSnapshot } from "../../application-map/mapTypes";

export type MapProposalChange = PlannedChange;
export type ProposalChangesInput = { operations: Operation[]; references: ReadReference[]; snapshot: MapSnapshot };

export function proposalChanges(input: ProposalChangesInput): MapProposalChange[] {
  return planMapChanges({ snapshot: input.snapshot, references: input.references, operations: input.operations }).changes;
}
