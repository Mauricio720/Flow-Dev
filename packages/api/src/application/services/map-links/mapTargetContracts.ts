import type { EntityType } from "../../application-map/mapTypes";

export type MapOperation = "create" | "change" | "remove" | "investigate";
export type LinkedTarget = { kind: "entity" | "connection"; itemId: string; operation: MapOperation; intent: string; baseRevision: number; name: string; type: string };
export type ProposedEntity = { kind: "new_entity"; proposalId: string; intent: string; name: string; type: EntityType; parentId: string | null; technology: string | null; responsibility: string | null };
export type MapTarget = LinkedTarget | ProposedEntity;
