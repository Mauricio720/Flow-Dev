import type { EntityFields, EntityState } from "./mapTypes";
import type { ConnectionFieldPatch } from "./connectionRules";
import type { EntityFieldPatch } from "./entityRules";

export type ClearableEntityField = "technology" | "responsibility" | "codeRefs" | "parentId";
export type ClearableConnectionField = "protocol" | "evidence";
export type Operation =
  | { op: "create_entity"; ref: string; parent: string | null; fields: Omit<EntityFields, "state"> & { state: EntityState | null } }
  | { op: "update_entity"; target: string; set: EntityFieldPatch & { parentId?: string | null }; clear: ClearableEntityField[] }
  | { op: "create_connection"; ref: string; source: string; target: string; fields: import("./mapTypes").ConnectionFields }
  | { op: "update_connection"; target: string; set: ConnectionFieldPatch; clear: ClearableConnectionField[] }
  | { op: "remove" | "restore"; target: string };
export type MapAgentOutput = { kind: "changes" | "question" | "answer"; message: string; operations: Operation[] };
