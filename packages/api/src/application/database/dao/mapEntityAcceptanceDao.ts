import type { TaskRevisionRecord } from "./taskDao";

export type MapEntityAcceptanceInput = { projectId: string; taskId: string; actorUserId: string; requestKey: string; expectedVersion: number; baseRevisionId: string; proposalId: string };
export type MapEntityAcceptanceResult = { revision: TaskRevisionRecord; version: number; entityId: string };

export interface MapEntityAcceptanceDao {
  accept(input: MapEntityAcceptanceInput): Promise<MapEntityAcceptanceResult>;
}
