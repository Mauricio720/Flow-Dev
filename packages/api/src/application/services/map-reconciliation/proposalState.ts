import type { Operation } from "../../application-map/mapOperations";
import type { MapEntity, MapSnapshot } from "../../application-map/mapTypes";
import type { ProposalTarget, ScopedProposal } from "./proposalScope";

type ProposalStateInput = { target: ProposalTarget; operations: Operation[]; snapshot: MapSnapshot; existingFiles: string[]; outcome: ScopedProposal["outcome"] };

export function proposalState(input: ProposalStateInput): ScopedProposal["state"] {
  if (input.target.kind !== "entity") return null;
  const entity = input.snapshot.entities.find((item) => item.id === input.target.id);
  if (staysPlanned({ entity, outcome: input.outcome, operations: input.operations })) return "planned";
  const paths = operationPaths(input.operations, entity?.codeRefs.map((ref) => ref.path) ?? []);
  return paths.some((path) => input.existingFiles.includes(path)) ? "identified" : "inferred";
}

export function staysPlanned({ entity, outcome, operations }: { entity: MapEntity | undefined; outcome: ScopedProposal["outcome"]; operations: Operation[] }) {
  const unbuilt = outcome === "unchanged" || (operations.length === 0 && outcome !== "created");
  return entity?.state === "planned" && unbuilt;
}

function operationPaths(operations: Operation[], current: string[]) {
  return operations.reduce((paths, operation) => {
    if (operation.op === "create_entity") return operation.fields.codeRefs.length ? operation.fields.codeRefs.map((reference) => reference.path) : paths;
    if (operation.op !== "update_entity") return paths;
    if (operation.clear.includes("codeRefs")) return [];
    return operation.set.codeRefs?.map((reference) => reference.path) ?? paths;
  }, current);
}
