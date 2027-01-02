export type MapContextDeliveryHistory = { deliveryId: string; purpose: string; sessionId: string | null; operationId: string | null; deliveredAt: Date; missingGuides: string[] };
export type MapContextHistoryVersion = { contextId: string; number: number; createdAt: Date; bytes: number; targets: number; deliveries: MapContextDeliveryHistory[] };
export interface MapContextHistoryDao {
  byTask(projectId: string, taskId: string): Promise<MapContextHistoryVersion[] | null>;
  content(projectId: string, taskId: string, number: number): Promise<string | null>;
}
