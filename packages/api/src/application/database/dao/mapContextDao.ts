import type { MapContextInput } from "../../services/map-context/mapContextTypes";

export type MapContextDelivery = { contextId: string; sessionId?: string; operationId?: string; missingGuides: string[] };
export type MapContextDao = {
  assemble(taskId: string, projectId: string): Promise<MapContextInput | null>;
  findOrCreateVersion(taskId: string, content: string, contentHash: string): Promise<{ contextId: string; number: number }>;
  recordDelivery(input: MapContextDelivery): Promise<void>;
};
