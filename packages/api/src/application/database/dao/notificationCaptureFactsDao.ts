export type NotificationCaptureSession = { taskId: string; projectId: string; purpose: string; directTurnReady: boolean };

export interface NotificationCaptureFactsDao {
  session(sessionId: string): Promise<NotificationCaptureSession | null>;
}
